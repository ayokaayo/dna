/**
 * The eval runner: for every brief × condition × agent, prepare a workspace, run the agent, score the
 * result, and write the summary. `tsx src/run.ts --briefs 1-3 --conditions spec,react --agents claude --parallel 2`.
 */
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import { AGENTS, runAgent, type Agent } from "./agents.ts"
import { Auditor } from "./render.ts"
import { writeReport } from "./report.ts"
import { scoreRun, type Result } from "./score.ts"
import { briefs, catalogDir, CONDITIONS, EVALS, outputFile, prepareWorkspace, type Condition } from "./workspace.ts"

function flag(name: string, fallback?: string): string | undefined {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? process.argv[at + 1] : fallback
}
const has = (name: string) => process.argv.includes(`--${name}`)

/** "1-3,7" → [1, 2, 3, 7]. */
function range(spec: string): number[] {
  return spec.split(",").flatMap((part) => {
    const [a, b] = part.split("-").map(Number)
    return b === undefined ? [a!] : Array.from({ length: b - a! + 1 }, (_, i) => a! + i)
  })
}

const stamp = flag("out") ?? new Date().toISOString().slice(0, 16).replace("T", "-").replaceAll(":", "")
const chosenBriefs = flag("briefs") ? range(flag("briefs")!) : null
const conditions = (flag("conditions")?.split(",") as Condition[] | undefined) ?? [...CONDITIONS]
const agents = (flag("agents")?.split(",") as Agent[] | undefined) ?? ["claude"]
const parallel = Number(flag("parallel", "2"))
const maxTurns = Number(flag("max-turns", "80"))
const timeoutMs = Number(flag("timeout", "25")) * 60000
const model = flag("model")

for (const c of conditions) if (!CONDITIONS.includes(c)) throw new Error(`unknown condition ${c}`)
for (const a of agents) if (!AGENTS.includes(a)) throw new Error(`unknown agent ${a}`)

const runRoot = join(homedir(), ".dna-evals", stamp)
const outRoot = join(EVALS, "runs", stamp)
mkdirSync(runRoot, { recursive: true })
mkdirSync(outRoot, { recursive: true })
const log = (line: string) => {
  const stamped = `${new Date().toISOString().slice(11, 19)} ${line}`
  console.log(stamped)
  appendFileSync(join(outRoot, "log.txt"), stamped + "\n")
}

const all = briefs().filter((b) => !chosenBriefs || chosenBriefs.includes(b.number))
const jobs = all.flatMap((brief) => conditions.flatMap((condition) => agents.map((agent) => ({ brief, condition, agent }))))
log(`eval ${stamp}: ${all.length} briefs × ${conditions.join(",")} × ${agents.join(",")} = ${jobs.length} runs, ${parallel} at a time, ${maxTurns} turns and ${timeoutMs / 60000} min each${model ? `, model ${model}` : ""}`)
log(`workspaces in ${runRoot}; results in ${outRoot}`)

const catalog = catalogDir(runRoot)

/** A CODEX_HOME with the person's login and model, and nothing else of theirs (no skills, plugins, hooks or MCP servers). */
function codexHome(): string | undefined {
  if (!agents.includes("codex")) return undefined
  const home = join(runRoot, "codex-home")
  const userHome = process.env.CODEX_HOME ?? join(homedir(), ".codex")
  if (!existsSync(join(home, "auth.json"))) {
    mkdirSync(home, { recursive: true })
    copyFileSync(join(userHome, "auth.json"), join(home, "auth.json"))
    const userConfig = existsSync(join(userHome, "config.toml")) ? readFileSync(join(userHome, "config.toml"), "utf8") : ""
    const keep = userConfig.split("\n").filter((l) => /^(model|model_reasoning_effort|service_tier) = /.test(l))
    writeFileSync(join(home, "config.toml"), keep.join("\n") + "\n")
  }
  return home
}
const codex = codexHome()
const auditor = await Auditor.open()
const results: Result[] = []

async function one({ brief, condition, agent }: (typeof jobs)[number]) {
  const name = `${brief.id}-${condition}-${agent}`
  const ws = join(runRoot, name)
  const out = join(outRoot, name)
  mkdirSync(out, { recursive: true })
  prepareWorkspace(ws, condition, brief, catalog)
  writeFileSync(join(out, "meta.json"), JSON.stringify({ ws, condition, brief, agent }, null, 2))
  if (has("prepare-only")) {
    log(`prepared ${name}`)
    return
  }
  log(`▶ ${name}`)
  const run = await runAgent(agent, ws, { model, maxTurns, timeoutMs, transcript: join(out, "transcript.jsonl"), codexHome: codex })
  log(`  ${name}: agent ${run.timedOut ? "timed out" : `exit ${run.exitCode}`}, ${run.turns} turns, ${run.commands.length} commands (${run.checks} checks, ${run.looks} looks), ${run.writes} writes, ${run.costUsd === null ? "cost unknown" : `$${run.costUsd.toFixed(2)}`}, ${(run.durationMs / 60000).toFixed(1)} min`)
  const output = join(ws, outputFile(condition))
  if (existsSync(output)) cpSync(output, join(out, outputFile(condition).replace("src/", "")))
  if (condition !== "spec" && existsSync(join(ws, "src"))) cpSync(join(ws, "src"), join(out, "src"), { recursive: true })
  const scores = await scoreRun(ws, condition, brief, out, auditor)
  const result: Result = { stamp, ...scores, agent: run }
  writeFileSync(join(out, "result.json"), JSON.stringify(result, null, 2))
  results.push(result)
  log(`✓ ${name}: completed=${scores.completed} issues=${scores.validity.issues} a11y=${scores.a11y ? `${scores.a11y.light.violations}/${scores.a11y.dark.violations}` : "–"} raw=${scores.rawValues.colours + scores.rawValues.lengths} components=${scores.output.components.length}${scores.validity.detail[0] ? ` (${scores.validity.detail[0].slice(0, 100)})` : ""}`)
}

const queue = [...jobs]
await Promise.all(
  Array.from({ length: Math.min(parallel, queue.length) }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      try {
        await one(job)
      } catch (e) {
        log(`✗ ${job.brief.id}-${job.condition}-${job.agent}: ${(e as Error).stack ?? e}`)
      }
    }
  }),
)
await auditor.close()
if (!has("prepare-only")) log(`summary: ${writeReport(stamp)}`)
