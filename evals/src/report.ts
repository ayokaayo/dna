/**
 * Folds an eval's result.json files into one summary: a table per condition and agent, then every run.
 * `tsx src/report.ts <stamp>` rebuilds results/<stamp>/summary.md and summary.json.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import type { Result } from "./score.ts"
import { EVALS } from "./workspace.ts"

export function readResults(stamp: string): Result[] {
  const root = join(EVALS, "runs", stamp)
  if (!existsSync(root)) return []
  return readdirSync(root)
    .sort()
    .map((name) => join(root, name, "result.json"))
    .filter(existsSync)
    .map((f) => JSON.parse(readFileSync(f, "utf8")) as Result)
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
const fmt = (n: number | null, digits = 1) => (n === null ? "–" : n.toFixed(digits))
const pct = (n: number, of: number) => (of ? `${Math.round((100 * n) / of)}%` : "–")
const minutes = (ms: number) => ms / 60000

// Provider quota is an interrupted experiment, including when a partial output renders.
// Keep the evidence, but do not count these as screen-building successes or failures.
const quotaLimited = (r: Result): boolean => r.agent?.errors.some((error) =>
  /you['’]ve hit your (?:session|usage|weekly) limit|usage limit reached|insufficient_quota/i.test(error),
) ?? false

export interface Group {
  condition: string
  agent: string
  runs: number
  eligibleRuns: number
  quotaLimited: number
  completed: number
  valid: number
  a11yLight: number | null
  a11yDark: number | null
  rawValues: number | null
  components: number | null
  checks: number | null
  looks: number | null
  writes: number | null
  turns: number | null
  costUsd: number | null
  minutes: number | null
}

export function groups(results: Result[]): Group[] {
  const keys = [...new Set(results.map((r) => `${r.condition}|${r.agent?.agent ?? "none"}`))]
  return keys.map((key) => {
    const [condition, agent] = key.split("|") as [string, string]
    const recorded = results.filter((r) => r.condition === condition && (r.agent?.agent ?? "none") === agent)
    const rs = recorded.filter((r) => !quotaLimited(r))
    const done = rs.filter((r) => r.completed)
    const withAgent = rs.filter((r) => r.agent)
    return {
      condition,
      agent,
      runs: recorded.length,
      eligibleRuns: rs.length,
      quotaLimited: recorded.length - rs.length,
      completed: done.length,
      valid: rs.filter((r) => r.output.exists && r.validity.issues === 0).length,
      a11yLight: mean(done.map((r) => r.a11y!.light.violations)),
      a11yDark: mean(done.map((r) => r.a11y!.dark.violations)),
      rawValues: mean(rs.filter((r) => r.output.exists).map((r) => r.rawValues.colours + r.rawValues.lengths)),
      components: mean(done.map((r) => r.output.components.length)),
      checks: mean(withAgent.map((r) => r.agent!.checks)),
      looks: mean(withAgent.map((r) => r.agent!.looks)),
      writes: mean(withAgent.map((r) => r.agent!.writes)),
      turns: mean(withAgent.map((r) => r.agent!.turns)),
      costUsd: mean(withAgent.filter((r) => r.agent!.costUsd !== null).map((r) => r.agent!.costUsd!)),
      minutes: mean(withAgent.map((r) => minutes(r.agent!.durationMs))),
    }
  })
}

export function summaryMarkdown(stamp: string, results: Result[]): string {
  const gs = groups(results)
  const excluded = results.filter(quotaLimited).length
  const lines = [
    `# Eval ${stamp}`,
    "",
    `${results.length} recorded runs across ${[...new Set(results.map((r) => r.brief.id))].length} briefs; conditions: ${[...new Set(results.map((r) => r.condition))].join(", ")}; agents: ${[...new Set(results.map((r) => r.agent?.agent ?? "none"))].join(", ")}. Recorded runs need not cover the full planned matrix.`,
    "",
    ...(excluded ? [`**Interrupted experiment:** ${excluded} quota-limited runs are excluded from every aggregate, including runs whose partial output renders. Their raw results remain below. These unequal samples cannot establish a comparison across conditions.`, ""] : []),
    "Eligible: recorded runs without an explicit provider quota error. Completed and Valid percentages use eligible runs as their denominator. Completed: the output draws without a page error (a spec must validate first). Valid: zero validator issues (spec) or zero type errors in the agent's files (react). A11y: affected nodes summed across axe-core rules (WCAG 2.x A and AA, contrast on), light / dark, mean over completed eligible runs. Raw: hex, rgb, hsl and px/rem/em literals in the source; these are allowed in plain React. Checks: validate, tsc or eslint commands the agent ran; looks: shot or preview commands. Effort and cost are means over eligible runs with agent data, not total batch spend.",
    "",
    "| Condition | Agent | Runs | Eligible | Quota-limited | Completed | Valid | A11y light | A11y dark | Raw values | Components | Checks | Looks | Writes | Turns | Cost $ | Minutes |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...gs.map((g) => `| ${g.condition} | ${g.agent} | ${g.runs} | ${g.eligibleRuns} | ${g.quotaLimited} | ${pct(g.completed, g.eligibleRuns)} | ${pct(g.valid, g.eligibleRuns)} | ${fmt(g.a11yLight)} | ${fmt(g.a11yDark)} | ${fmt(g.rawValues)} | ${fmt(g.components)} | ${fmt(g.checks)} | ${fmt(g.looks)} | ${fmt(g.writes)} | ${fmt(g.turns)} | ${fmt(g.costUsd, 2)} | ${fmt(g.minutes)} |`),
    "",
    "## Runs",
    "",
    "| Brief | Condition | Agent | Completed | Issues | A11y L/D | Raw | Components | Checks | Turns | Cost $ | Min | Notes |",
    "| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |",
    ...results.map((r) => {
      const a = r.agent
      const notes = [...(quotaLimited(r) ? ["quota-limited; excluded from aggregates"] : []), ...(a?.timedOut ? ["timed out"] : []), ...(a?.errors.length && !quotaLimited(r) ? ["agent error"] : []), ...r.validity.detail.slice(0, 1).map((d) => d.slice(0, 80))].join("; ")
      return `| ${r.brief.id} | ${r.condition} | ${a?.agent ?? "–"} | ${r.completed ? "yes" : "no"} | ${r.validity.issues} | ${r.a11y ? `${r.a11y.light.violations}/${r.a11y.dark.violations}` : "–"} | ${r.rawValues.colours + r.rawValues.lengths} | ${r.output.components.length} | ${a?.checks ?? "–"} | ${a?.turns ?? "–"} | ${a?.costUsd === null || a?.costUsd === undefined ? "–" : a.costUsd.toFixed(2)} | ${a ? fmt(minutes(a.durationMs)) : "–"} | ${notes} |`
    }),
    "",
    `Shots and transcripts: \`evals/runs/${stamp}/<brief>-<condition>-<agent>/\` (not committed).`,
    "",
  ]
  return lines.join("\n")
}

export function writeReport(stamp: string): string {
  const results = readResults(stamp)
  const dir = join(EVALS, "results", stamp)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, "summary.md"), summaryMarkdown(stamp, results))
  writeFileSync(join(dir, "summary.json"), JSON.stringify({ stamp, groups: groups(results), runs: results }, null, 2))
  return join(dir, "summary.md")
}

if (process.argv[1]?.endsWith("report.ts")) {
  const stamp = process.argv[2]
  if (!stamp) throw new Error("usage: tsx src/report.ts <stamp>")
  console.log(writeReport(stamp))
}
