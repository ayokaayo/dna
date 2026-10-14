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
 */
import { agentCatalog, llmsTxt, validateScreen, type SpecIssue } from "@dna/contracts"
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const [command, ...rest] = process.argv.slice(2)
const flags = new Set(rest.filter((a) => a.startsWith("--")))
const args = rest.filter((a, i) => !a.startsWith("--") && rest[i - 1] !== "--out")

function usage(): never {
  console.error("Usage:\n  dna validate [file-or-directory ...] [--json]\n  dna catalog [--out dir]")
  process.exit(2)
}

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
  const at = rest.indexOf("--out")
  const out = resolve(process.cwd(), at >= 0 && rest[at + 1] ? rest[at + 1]! : "dna-catalog")
  mkdirSync(out, { recursive: true })
  const data = agentCatalog()
  writeFileSync(join(out, "catalog.json"), JSON.stringify(data, null, 2) + "\n")
  mkdirSync(join(out, "components"), { recursive: true })
  for (const c of data.components) writeFileSync(join(out, "components", `${c.name}.json`), JSON.stringify(c, null, 2) + "\n")
  writeFileSync(join(out, "llms.txt"), llmsTxt())
  console.log(`Wrote catalog.json, ${data.components.length} component files and llms.txt to ${relative(process.cwd(), out) || "."}`)
}

if (command === "validate") validate()
else if (command === "catalog") catalog()
else usage()
