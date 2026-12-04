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
 * dna preview <file> [--theme t.json] [--port 4300] [--mode light|dark] [--show both|web|native]
 *   Serves the spec drawn with the web components and, beside them, the native
 *   ones in a phone frame. The page reloads whenever the file changes, so an
 *   agent's edits show up as it saves them. An invalid spec shows its issues.
 *   --theme draws it in a theme made from a parameters file, watched too.
 *
 * dna shot <file> [--theme t.json] [--out file.png] [--width 1440] [--mode light|dark] [--show both|web|native]
 *   Writes the same preview as a PNG (default: the spec's name with .png), so
 *   an agent can look at what it built. Needs Chromium: set DNA_CHROMIUM, or
 *   run npx playwright install chromium.
 *
 * dna theme check <file> [--json]
 *   Checks a theme parameters file (*.theme.json) and makes the theme: every
 *   text role is proved against the theme's minimum contrast in light and
 *   dark. Prints each issue by JSON path, or what the theme passed. Exits 1 on
 *   issues.
 *
 * dna theme export <file> [--out dir]
 *   Writes the theme for use outside this repo (default ./<name>-theme): the
 *   parameters, theme.css scoped to data-dna-theme="<name>", DTCG token files
 *   for design tools, native.json for DnaProvider's theme prop, and the
 *   contrast report.
 *
 * dna theme schema
 *   Prints the theme parameters as JSON Schema, with what each one does.
 */
import { agentCatalog, llmsTxt, validateScreen, type SpecIssue } from "@dna/contracts"
import { checkTheme, themeJsonSchema } from "@dna/tokens/studio"
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const [command, ...rest] = process.argv.slice(2)
/** Flags that take a value: the word after them is the value, not a path. */
const VALUED = new Set(["--out", "--port", "--width", "--mode", "--show", "--theme"])
const flags = new Set(rest.filter((a) => a.startsWith("--")))
const args = rest.filter((a, i) => !a.startsWith("--") && !VALUED.has(rest[i - 1]!))

function usage(): never {
  console.error(
    [
      "Usage:",
      "  dna validate [file-or-directory ...] [--json]",
      "  dna catalog [--out dir]",
      "  dna preview <file> [--theme t.json] [--port 4300] [--mode light|dark] [--show both|web|native]",
      "  dna shot <file> [--theme t.json] [--out file.png] [--width 1440] [--mode light|dark] [--show both|web|native]",
      "  dna theme check <file> [--json]",
      "  dna theme export <file> [--out dir]",
      "  dna theme schema",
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

function existingFile(path: string): string {
  const file = resolve(process.cwd(), path)
  if (!existsSync(file) || statSync(file).isDirectory()) {
    console.error(`dna: ${path} is not a file`)
    process.exit(2)
  }
  return file
}

/** The one file a command works on. */
function oneFile(list: string[] = args): string {
  if (list.length !== 1) usage()
  return existingFile(list[0]!)
}

const themeFile = () => {
  const path = option("--theme")
  return path === undefined ? undefined : existingFile(path)
}

function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, "utf8"))
  } catch (e) {
    console.error(`dna: ${relative(process.cwd(), file)} is not valid JSON (${(e as Error).message})`)
    process.exit(1)
  }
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
  writeFileSync(join(out, "theme.schema.json"), JSON.stringify(themeJsonSchema(), null, 2) + "\n")
  writeFileSync(join(out, "llms.txt"), llmsTxt())
  console.log(`Wrote catalog.json, ${data.components.length} component files, theme.schema.json and llms.txt to ${relative(process.cwd(), out) || "."}`)
}

// The preview pulls in both renderers and a bundler, so it loads only for the commands that need it.
async function preview() {
  const file = oneFile()
  const theme = themeFile()
  const { servePreview } = await import("@dna/preview")
  const port = number("--port") ?? 4300
  const server = await servePreview(file, {
    port,
    mode: option("--mode", MODES) ?? "light",
    show: option("--show", SHOWS) ?? "both",
    label: relative(process.cwd(), file),
    ...(theme && { theme }),
  })
  console.log(`Previewing ${relative(process.cwd(), file)} at http://localhost:${port} (reloads on save, Ctrl+C to stop)`)
  process.on("SIGINT", () => server.close(() => process.exit(0)))
}

async function shot() {
  const file = oneFile()
  const themePath = themeFile()
  const theme = themePath && readJson(themePath)
  const { readSpec, screenshot } = await import("@dna/preview")
  const out = resolve(process.cwd(), option("--out") ?? file.replace(/\.json$/, "") + ".png")
  const spec = readSpec(file)
  const png = await screenshot(
    {
      spec,
      file: relative(process.cwd(), file),
      mode: option("--mode", MODES) ?? "light",
      show: option("--show", SHOWS) ?? "both",
      ...(theme !== undefined && { theme }),
    },
    { width: number("--width") ?? 1440 },
  )
  writeFileSync(out, png)
  const themeIssues = theme === undefined ? 0 : checkTheme(theme).ok ? 0 : 1
  const issues = themeIssues || validateScreen(spec).length
  const what = themeIssues ? "the theme has issues" : `the spec has ${issues} issue${issues === 1 ? "" : "s"}`
  console.log(`Wrote ${relative(process.cwd(), out)}${issues ? ` (${what}; the image lists them)` : ""}`)
  process.exit(issues ? 1 : 0)
}

function theme() {
  const [sub, ...files] = args
  if (sub === "schema") {
    console.log(JSON.stringify(themeJsonSchema(), null, 2))
    return
  }
  if (sub !== "check" && sub !== "export") usage()
  const file = oneFile(files)
  const result = checkTheme(readJson(file))
  const name = relative(process.cwd(), file)

  if (sub === "check") {
    if (flags.has("--json")) {
      const report = result.ok ? { valid: true, name: result.theme.generated.name, contrast: result.contrast } : { valid: false, issues: result.issues }
      console.log(JSON.stringify(report, null, 2))
    } else if (result.ok) {
      const { checks, adjusted } = result.contrast
      console.log(`✓ ${name}: theme "${result.theme.generated.name}", ${checks} contrast checks passed in light and dark`)
      for (const c of adjusted) console.log(`  ${c.role} (${c.mode}) moved off step ${c.movedFrom} to reach ${c.min}:1 against ${c.against}`)
    } else {
      console.log(`✗ ${name}`)
      for (const issue of result.issues) console.log(`  ${issue.path}: ${issue.message}`)
    }
    process.exit(result.ok ? 0 : 1)
  }

  if (!result.ok) {
    for (const issue of result.issues) console.error(`${issue.path}: ${issue.message}`)
    console.error(`dna: ${name} has issues; run dna theme check ${name}`)
    process.exit(1)
  }
  const t = result.theme
  const out = resolve(process.cwd(), option("--out") ?? `${t.generated.name}-theme`)
  const json = (path: string, data: unknown) => writeFileSync(join(out, path), JSON.stringify(data, null, 2) + "\n")
  mkdirSync(join(out, "tokens"), { recursive: true })
  json(`${t.generated.name}.theme.json`, readJson(file))
  writeFileSync(join(out, "theme.css"), `/* Theme "${t.generated.name}", made by dna theme export. Scope: data-dna-theme="${t.generated.name}". */\n${t.css}\n`)
  json("tokens/shared.tokens.json", t.generated.shared)
  json("tokens/color.light.tokens.json", t.generated.modes.light)
  json("tokens/color.dark.tokens.json", t.generated.modes.dark)
  json("native.json", t.native)
  json("contrast.json", t.generated.contrast)
  console.log(`Wrote theme "${t.generated.name}" to ${relative(process.cwd(), out) || "."}: theme.css, tokens/*.tokens.json (DTCG), native.json and contrast.json`)
}

if (command === "validate") validate()
else if (command === "catalog") catalog()
else if (command === "preview") await preview()
else if (command === "shot") await shot()
else if (command === "theme") theme()
else usage()
