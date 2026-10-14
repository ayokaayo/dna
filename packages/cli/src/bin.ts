#!/usr/bin/env node
/**
 * dna validate [paths...] [--json]
 *   Validates screen specs (*.json) against the DNA catalog and prints every
 *   issue with its code and JSON path. Exits 1 when any spec has issues, so CI
 *   and agents can gate on it. Directories are searched for *.json files. With
 *   no paths it validates examples/screens from the repository root. --json
 *   prints one machine-readable report instead, for agents.
 *
 * dna catalog [--out dir]
 *   Writes catalog.json, one components/<Name>.json per contract and llms.txt,
 *   all generated from the contracts, to dir (default ./dna-catalog). These
 *   are what agents read to build with DNA.
 *
 * dna preview <file> [--port 4300] [--mode light|dark] [--show both|web|native]
 *   Serves the spec drawn with the web components and, beside them, the native
 *   ones in a phone frame. The page reloads whenever the file changes, so an
 *   agent's edits show up as it saves them. An invalid spec shows its issues.
 *
 * dna shot <file> [--out file.png] [--width 1440] [--mode light|dark] [--show both|web|native]
 *   Writes the same preview as a PNG (default: the spec's name with .png), so
 *   an agent can look at what it built. Needs Chromium: set DNA_CHROMIUM, or
 *   run npx playwright install chromium.
 */
import { agentCatalog, llmsTxt, validateScreen, type SpecIssue } from "@dna/contracts"
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const [command, ...rest] = process.argv.slice(2)
/** Flags that take a value: the word after them is the value, not a path. */
const VALUED = new Set(["--out", "--port", "--width", "--mode", "--show"])
const flags = new Set(rest.filter((a) => a.startsWith("--")))
const args = rest.filter((a, i) => !a.startsWith("--") && !VALUED.has(rest[i - 1]!))

function usage(): never {
  console.error(
    [
      "Usage:",
      "  dna validate [file-or-directory ...] [--json]",
      "  dna catalog [--out dir]",
      "  dna preview <file> [--port 4300] [--mode light|dark] [--show both|web|native]",
      "  dna shot <file> [--out file.png] [--width 1440] [--mode light|dark] [--show both|web|native]",
    ].join("\n"),
  )
  process.exit(2)
}

/** A flag's value, checked against the allowed ones when given. */
function option<T extends string>(name: string, allowed?: readonly T[]): T | undefined {
  const at = rest.indexOf(name)
  if (at < 0) return undefined
  const value = rest[at + 1]
  if (value === undefined || (allowed && !allowed.includes(value as T))) {
    console.error(`dna: ${name} takes ${allowed ? allowed.join(" or ") : "a value"}`)
    process.exit(2)
  }
  return value as T
}

function number(name: string): number | undefined {
  const value = option(name)
  if (value === undefined) return undefined
  const n = Number(value)
  if (!Number.isInteger(n) || n <= 0) {
    console.error(`dna: ${name} takes a positive whole number`)
    process.exit(2)
  }
  return n
}

/** The one spec file preview and shot work on. */
function specFile(): string {
  if (args.length !== 1) usage()
  const file = resolve(process.cwd(), args[0]!)
  if (!existsSync(file) || statSync(file).isDirectory()) {
    console.error(`dna: ${args[0]} is not a file`)
    process.exit(2)
  }
  return file
}

const MODES = ["light", "dark"] as const
const SHOWS = ["both", "web", "native"] as const

function collect(path: string): string[] {
  if (!existsSync(path)) {
    console.error(`dna: ${path} does not exist`)
    process.exit(2)
  }
  if (!statSync(path).isDirectory()) return [path]
  return readdirSync(path)
    .sort()
    .flatMap((f) => (f.endsWith(".json") || statSync(join(path, f)).isDirectory() ? collect(join(path, f)) : []))
}

function validate() {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..")
  const targets = args.length ? args.map((a) => resolve(process.cwd(), a)) : [join(repoRoot, "examples/screens")]
  const results = targets.flatMap(collect).map((file) => {
    const name = relative(process.cwd(), file)
    let spec: unknown
    try {
      spec = JSON.parse(readFileSync(file, "utf8"))
    } catch (e) {
      const issue: SpecIssue = { code: "invalid-spec", path: "$", message: `not valid JSON (${(e as Error).message})` }
      return { file: name, issues: [issue] }
    }
    return { file: name, issues: validateScreen(spec) }
  })
  const failed = results.filter((r) => r.issues.length).length

  if (flags.has("--json")) {
    console.log(JSON.stringify({ valid: failed === 0, files: results }, null, 2))
  } else {
    for (const { file, issues } of results) {
      console.log(`${issues.length ? "✗" : "✓"} ${file}`)
      for (const issue of issues) console.log(`  ${issue.path}: [${issue.code}] ${issue.message}`)
    }
    console.log(`\n${results.length - failed} of ${results.length} screen spec(s) valid`)
  }
  process.exit(failed ? 1 : 0)
}

function catalog() {
  const out = resolve(process.cwd(), option("--out") ?? "dna-catalog")
  mkdirSync(out, { recursive: true })
  const data = agentCatalog()
  writeFileSync(join(out, "catalog.json"), JSON.stringify(data, null, 2) + "\n")
  mkdirSync(join(out, "components"), { recursive: true })
  for (const c of data.components) writeFileSync(join(out, "components", `${c.name}.json`), JSON.stringify(c, null, 2) + "\n")
  writeFileSync(join(out, "llms.txt"), llmsTxt())
  console.log(`Wrote catalog.json, ${data.components.length} component files and llms.txt to ${relative(process.cwd(), out) || "."}`)
}

// The preview pulls in both renderers and a bundler, so it loads only for the commands that need it.
async function preview() {
  const file = specFile()
  const { servePreview } = await import("@dna/preview")
  const port = number("--port") ?? 4300
  const server = await servePreview(file, { port, mode: option("--mode", MODES) ?? "light", show: option("--show", SHOWS) ?? "both", label: relative(process.cwd(), file) })
  console.log(`Previewing ${relative(process.cwd(), file)} at http://localhost:${port} (reloads on save, Ctrl+C to stop)`)
  process.on("SIGINT", () => server.close(() => process.exit(0)))
}

async function shot() {
  const file = specFile()
  const { readSpec, screenshot } = await import("@dna/preview")
  const out = resolve(process.cwd(), option("--out") ?? file.replace(/\.json$/, "") + ".png")
  const spec = readSpec(file)
  const png = await screenshot(
    { spec, file: relative(process.cwd(), file), mode: option("--mode", MODES) ?? "light", show: option("--show", SHOWS) ?? "both" },
    { width: number("--width") ?? 1440 },
  )
  writeFileSync(out, png)
  const issues = validateScreen(spec).length
  console.log(`Wrote ${relative(process.cwd(), out)}${issues ? ` (the spec has ${issues} issue${issues === 1 ? "" : "s"}; the image lists them)` : ""}`)
  process.exit(issues ? 1 : 0)
}

if (command === "validate") validate()
else if (command === "catalog") catalog()
else if (command === "preview") await preview()
else if (command === "shot") await shot()
else usage()
