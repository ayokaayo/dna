/**
 * One fresh folder per run, outside the repo, holding only what the condition allows: the brief, the
 * condition's instructions, and for the React conditions a node_modules of links to the repo's own
 * React, TypeScript and (for react-dna) @dna/web. The spec condition gets a `dna` bin and the catalog.
 */
import { spawnSync } from "node:child_process"
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

export type Condition = "spec" | "react-dna" | "react"
export const CONDITIONS: readonly Condition[] = ["spec", "react-dna", "react"]

export interface Brief {
  /** File name without extension, e.g. "01-team-members". */
  id: string
  number: number
  title: string
  text: string
}

const here = dirname(fileURLToPath(import.meta.url))
export const EVALS = resolve(here, "..")
export const REPO = resolve(EVALS, "..")
const require = createRequire(import.meta.url)
const pkgDir = (name: string) => dirname(require.resolve(`${name}/package.json`))

export const REACT = pkgDir("react")
export const REACT_DOM = pkgDir("react-dom")

export function briefs(): Brief[] {
  const dir = join(EVALS, "briefs")
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => {
      const text = readFileSync(join(dir, f), "utf8")
      const id = f.replace(/\.md$/, "")
      return { id, number: Number.parseInt(id, 10), title: text.split("\n")[0]!.replace(/^#\s*/, ""), text }
    })
}

/** The file the agent must produce, relative to the workspace. */
export const outputFile = (condition: Condition) => (condition === "spec" ? "screen.json" : "src/Screen.tsx")

/** Writes the agent catalog once per eval run and returns its folder. */
export function catalogDir(runRoot: string): string {
  const out = join(runRoot, "dna-catalog")
  if (existsSync(join(out, "llms.txt"))) return out
  const r = spawnSync(process.execPath, ["--no-warnings", join(REPO, "packages/cli/src/bin.ts"), "catalog", "--out", out], { encoding: "utf8" })
  if (r.status !== 0) throw new Error(`dna catalog failed: ${r.stderr}`)
  return out
}

const link = (from: string, to: string) => {
  mkdirSync(dirname(from), { recursive: true })
  symlinkSync(to, from)
}

const script = (file: string, body: string) => {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `#!/bin/sh\n${body}\n`)
  chmodSync(file, 0o755)
}

const TSCONFIG = {
  compilerOptions: {
    target: "ES2022",
    module: "ESNext",
    moduleResolution: "Bundler",
    lib: ["ES2023", "DOM", "DOM.Iterable"],
    jsx: "react-jsx",
    strict: true,
    noUncheckedIndexedAccess: true,
    verbatimModuleSyntax: true,
    isolatedModules: true,
    skipLibCheck: true,
    resolveJsonModule: true,
    noEmit: true,
    allowImportingTsExtensions: true,
    types: [],
  },
  include: ["src", "env.d.ts"],
}

/** Plain CSS imports are a module to TypeScript 6; the host bundles them, so they are declared here. */
const ENV_DTS = 'declare module "*.css"\n'


export function prepareWorkspace(dir: string, condition: Condition, brief: Brief, catalog: string): void {
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const instructions = readFileSync(join(EVALS, "conditions", condition, "AGENTS.md"), "utf8")
  writeFileSync(join(dir, "TASK.md"), readFileSync(join(EVALS, "conditions/common.md"), "utf8"))
  writeFileSync(join(dir, "AGENTS.md"), instructions)
  writeFileSync(join(dir, "CLAUDE.md"), instructions)
  writeFileSync(join(dir, "BRIEF.md"), brief.text)
  const nm = join(dir, "node_modules")
  if (condition === "spec") {
    script(join(nm, ".bin/dna"), `exec "${process.execPath}" --no-warnings "${join(REPO, "packages/cli/src/bin.ts")}" "$@"`)
    cpSync(catalog, join(dir, "dna-catalog"), { recursive: true })
    cpSync(join(REPO, "examples/screens"), join(dir, "examples"), { recursive: true })
    return
  }
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "screen", private: true, type: "module" }, null, 2))
  writeFileSync(join(dir, "tsconfig.json"), JSON.stringify(TSCONFIG, null, 2))
  writeFileSync(join(dir, "env.d.ts"), ENV_DTS)
  mkdirSync(join(dir, "src"))
  link(join(nm, "react"), REACT)
  link(join(nm, "react-dom"), REACT_DOM)
  link(join(nm, "@types/react"), pkgDir("@types/react"))
  link(join(nm, "@types/react-dom"), pkgDir("@types/react-dom"))
  const typescript = pkgDir("typescript")
  link(join(nm, "typescript"), typescript)
  script(join(nm, ".bin/tsc"), `exec "${process.execPath}" "${join(typescript, "bin/tsc")}" "$@"`)
  if (condition === "react-dna") {
    link(join(nm, "@dna/web"), join(REPO, "packages/web"))
    cpSync(catalog, join(dir, "dna-catalog"), { recursive: true })
  }
}
