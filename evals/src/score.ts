/**
 * Scores one run: did the agent finish, is the output valid, how accessible is it in both modes, how many
 * raw values it reached for, and what it cost. `tsx src/score.ts <stamp>` rescores every run of an eval.
 */
import { validateScreen } from "@dna/contracts"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import type { AgentRun } from "./agents.ts"
import { Auditor, reactPage, specPage, type Mode } from "./render.ts"
import { EVALS, outputFile, type Brief, type Condition } from "./workspace.ts"

export interface Scores {
  brief: { id: string; title: string }
  condition: Condition
  /** The output exists and draws without a page error (a spec must also be valid, or nothing draws). */
  completed: boolean
  output: { file: string; exists: boolean; bytes: number; components: string[] }
  validity: { kind: "spec" | "tsc"; issues: number; detail: string[] }
  rawValues: { colours: number; lengths: number }
  a11y: Record<Mode, { violations: number; byRule: Record<string, number>; pageErrors: number }> | null
  shots: string[]
  scoredAt: string
}

export interface Result extends Scores {
  stamp: string
  agent: AgentRun | null
}

const COLOUR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|oklch|oklab|color-mix)\(/gi
const LENGTH = /(?<![\w.#-])\d*\.?\d+(?:px|rem|em|vh|vw|pt)\b/g

function sources(ws: string, condition: Condition): string[] {
  if (condition === "spec") return [join(ws, "screen.json")].filter(existsSync)
  const dir = join(ws, "src")
  if (!existsSync(dir)) return []
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : /\.(tsx?|css)$/.test(f) ? [join(d, f)] : []))
  return walk(dir)
}

function rawValues(files: string[]): Scores["rawValues"] {
  let colours = 0
  let lengths = 0
  for (const f of files) {
    const text = readFileSync(f, "utf8")
    colours += text.match(COLOUR)?.length ?? 0
    lengths += text.match(LENGTH)?.length ?? 0
  }
  return { colours, lengths }
}

const nodeTypes = (node: unknown, into: Set<string>): Set<string> => {
  if (!node || typeof node !== "object") return into
  const n = node as { type?: unknown; slots?: Record<string, unknown> }
  if (typeof n.type === "string") into.add(n.type)
  for (const slot of Object.values(n.slots ?? {})) if (Array.isArray(slot)) slot.forEach((c) => nodeTypes(c, into))
  return into
}

const dnaImports = (files: string[]): string[] => {
  const names = new Set<string>()
  for (const f of files) {
    for (const m of readFileSync(f, "utf8").matchAll(/import\s*\{([^}]*)\}\s*from\s*["']@dna\/web["']/g)) {
      m[1]!.split(",").map((s) => s.trim().split(/\s+as\s+/)[0]!.trim()).filter(Boolean).forEach((n) => names.add(n))
    }
  }
  return [...names].sort()
}

function tsc(ws: string): string[] {
  const r = spawnSync(join(ws, "node_modules/.bin/tsc"), ["--noEmit", "-p", "tsconfig.json"], { cwd: ws, encoding: "utf8" })
  // Only the agent's files count; a type error inside a linked package would be the package's problem, not the run's.
  return (r.stdout + r.stderr).split("\n").filter((l) => /^src\/.*error TS/.test(l))
}

const a11yOf = (violations: Array<{ id: string; nodes: number }>, pageErrors: string[]) => ({
  violations: violations.reduce((n, v) => n + v.nodes, 0),
  byRule: Object.fromEntries(violations.map((v) => [v.id, v.nodes])),
  pageErrors: pageErrors.length,
})

export async function scoreRun(ws: string, condition: Condition, brief: Brief, outDir: string, auditor: Auditor): Promise<Scores> {
  mkdirSync(outDir, { recursive: true })
  const file = outputFile(condition)
  const path = join(ws, file)
  const exists = existsSync(path)
  const files = sources(ws, condition)
  const scores: Scores = {
    brief: { id: brief.id, title: brief.title },
    condition,
    completed: false,
    output: { file, exists, bytes: exists ? statSync(path).size : 0, components: [] },
    validity: { kind: condition === "spec" ? "spec" : "tsc", issues: 0, detail: [] },
    rawValues: rawValues(files),
    a11y: null,
    shots: [],
    scoredAt: new Date().toISOString(),
  }
  if (!exists) return scores
  const shot = (name: string, png: Buffer) => {
    writeFileSync(join(outDir, name), png)
    scores.shots.push(name)
  }
  try {
    if (condition === "spec") {
      let spec: unknown
      try {
        spec = JSON.parse(readFileSync(path, "utf8"))
      } catch (e) {
        scores.validity = { kind: "spec", issues: 1, detail: [`not JSON: ${(e as Error).message}`] }
        return scores
      }
      const issues = validateScreen(spec)
      scores.validity = { kind: "spec", issues: issues.length, detail: issues.slice(0, 20).map((i) => `${i.code} ${i.path}: ${i.message}`) }
      scores.output.components = [...nodeTypes((spec as { root?: unknown }).root, new Set())].sort()
      if (issues.length) return scores
      const a11y = {} as NonNullable<Scores["a11y"]>
      for (const mode of ["light", "dark"] as const) {
        const audit = await auditor.audit(await specPage(spec, mode, "web"), mode, ".pane.web")
        a11y[mode] = a11yOf(audit.violations, audit.pageErrors)
        shot(`web-${mode}.png`, audit.png)
      }
      const phone = await auditor.audit(await specPage(spec, "light", "native"), "light", ".pane.phone", 600)
      shot("phone-light.png", phone.png)
      scores.a11y = a11y
      scores.completed = a11y.light.pageErrors === 0 && a11y.dark.pageErrors === 0
      return scores
    }
    const errors = tsc(ws)
    scores.validity = { kind: "tsc", issues: errors.length, detail: errors.slice(0, 20) }
    if (condition === "react-dna") scores.output.components = dnaImports(files)
    const a11y = {} as NonNullable<Scores["a11y"]>
    for (const mode of ["light", "dark"] as const) {
      const audit = await auditor.audit(await reactPage(ws, condition === "react-dna", mode), mode, "#root")
      a11y[mode] = a11yOf(audit.violations, audit.pageErrors)
      shot(`web-${mode}.png`, audit.png)
    }
    scores.a11y = a11y
    scores.completed = a11y.light.pageErrors === 0 && a11y.dark.pageErrors === 0
  } catch (e) {
    scores.validity.detail.push(`render failed: ${(e as Error).message.split("\n")[0]}`)
    scores.completed = false
  }
  return scores
}

/** `tsx src/score.ts <stamp>`: rescores every run of an eval from its workspaces, keeping the agent numbers. */
if (process.argv[1]?.endsWith("score.ts")) {
  const stamp = process.argv[2]
  if (!stamp) throw new Error("usage: tsx src/score.ts <stamp>")
  const root = join(EVALS, "runs", stamp)
  const auditor = await Auditor.open()
  try {
    for (const name of readdirSync(root).sort()) {
      const metaFile = join(root, name, "meta.json")
      if (!existsSync(metaFile)) continue
      const meta = JSON.parse(readFileSync(metaFile, "utf8")) as { ws: string; condition: Condition; brief: Brief }
      const resultFile = join(root, name, "result.json")
      const previous = existsSync(resultFile) ? (JSON.parse(readFileSync(resultFile, "utf8")) as Result) : null
      const scores = await scoreRun(meta.ws, meta.condition, meta.brief, join(root, name), auditor)
      const result: Result = { stamp, ...scores, agent: previous?.agent ?? null }
      writeFileSync(resultFile, JSON.stringify(result, null, 2))
      console.log(`${name}: completed=${scores.completed} issues=${scores.validity.issues} a11y=${scores.a11y ? `${scores.a11y.light.violations}/${scores.a11y.dark.violations}` : "-"}`)
    }
  } finally {
    await auditor.close()
  }
}
