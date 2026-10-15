import assert from "node:assert/strict"
import { test } from "node:test"
import { groups, summaryMarkdown } from "./report.ts"
import type { Result } from "./score.ts"

function result(overrides: Partial<Result> = {}): Result {
  return {
    stamp: "test",
    brief: { id: "01-team-members", title: "Team members" },
    condition: "spec",
    completed: true,
    output: { file: "screen.json", exists: true, bytes: 100, components: ["Stack", "Text"] },
    validity: { kind: "spec", issues: 0, detail: [] },
    rawValues: { colours: 0, lengths: 0 },
    a11y: {
      light: { violations: 0, byRule: {}, pageErrors: 0 },
      dark: { violations: 0, byRule: {}, pageErrors: 0 },
    },
    shots: [],
    scoredAt: "2026-10-15T06:00:00Z",
    agent: {
      agent: "claude", model: null, exitCode: 0, timedOut: false,
      durationMs: 120000, turns: 20, costUsd: 2,
      tokens: { input: 100, output: 100, cacheRead: 0 },
      commands: [], writes: 2, checks: 2, looks: 1, errors: [],
    },
    ...overrides,
  }
}

const quotaRun = (completed: boolean) => result({
  completed,
  output: { file: "screen.json", exists: completed, bytes: completed ? 100 : 0, components: [] },
  agent: {
    ...result().agent!, exitCode: 1, durationMs: 1000, turns: 1, costUsd: 0,
    errors: ["You've hit your session limit · resets 12:30pm (Europe/Madrid)"],
  },
})

test("quota-interrupted runs do not lower completion or dilute effort averages, even if they rendered", () => {
  const runs = [result(), quotaRun(false), quotaRun(true)]
  const [group] = groups(runs)
  assert.equal(group!.runs, 3)
  assert.equal(group!.eligibleRuns, 1)
  assert.equal(group!.quotaLimited, 2)
  assert.equal(group!.completed, 1)
  assert.equal(group!.valid, 1)
  assert.equal(group!.minutes, 2)
  assert.equal(group!.costUsd, 2)
  assert.equal(group!.turns, 20)
  assert.match(summaryMarkdown("test", runs), /\| 100% \| 100% \|/)
})

test("an entirely quota-limited condition has no measurable rate or averages", () => {
  const runs = [quotaRun(false)]
  const [group] = groups(runs)
  assert.equal(group!.eligibleRuns, 0)
  assert.equal(group!.costUsd, null)
  assert.equal(group!.minutes, null)
  const markdown = summaryMarkdown("test", runs)
  assert.match(markdown, /quota-limited/i)
  assert.doesNotMatch(markdown, /0%/)
  assert.match(markdown, /01-team-members/)
})

test("ordinary agent errors and timeouts remain in the measured denominator", () => {
  const failed = result({
    completed: false,
    output: { file: "screen.json", exists: false, bytes: 0, components: [] },
    agent: { ...result().agent!, timedOut: true, exitCode: 1, errors: ["maximum turns reached"] },
  })
  const [group] = groups([result(), failed])
  assert.equal(group!.eligibleRuns, 2)
  assert.equal(group!.quotaLimited, 0)
  assert.equal(group!.completed, 1)
  assert.match(summaryMarkdown("test", [result(), failed]), /50%/)
})
