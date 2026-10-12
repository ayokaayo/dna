#!/usr/bin/env node
/**
 * dna validate [paths...]
 *
 * Validates screen specs (*.json) against the DNA catalog and prints every
 * issue with its JSON path. Exits 1 when any spec has issues, so CI and agents
 * can gate on it. Directories are searched for *.json files. With no paths it
 * validates examples/screens from the repository root.
 */
import { validateScreen } from "@dna/contracts"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const [command, ...args] = process.argv.slice(2)

function usage(): never {
  console.error("Usage: dna validate [file-or-directory ...]")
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

if (command !== "validate") usage()

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..")
const targets = args.length ? args.map((a) => resolve(process.cwd(), a)) : [join(repoRoot, "examples/screens")]
const files = targets.flatMap(collect)
let failed = 0

for (const file of files) {
  const name = relative(process.cwd(), file)
  let spec: unknown
  try {
    spec = JSON.parse(readFileSync(file, "utf8"))
  } catch (e) {
    console.log(`✗ ${name}\n  $: not valid JSON (${(e as Error).message})`)
    failed++
    continue
  }
  const issues = validateScreen(spec)
  if (issues.length === 0) {
    console.log(`✓ ${name}`)
    continue
  }
  failed++
  console.log(`✗ ${name}`)
  for (const issue of issues) console.log(`  ${issue.path}: ${issue.message}`)
}

console.log(`\n${files.length - failed} of ${files.length} screen spec(s) valid`)
process.exit(failed ? 1 : 0)
