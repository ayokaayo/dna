/**
 * Everything the pilot remembers, in one reducer. Each action is something a JSON spec would have to be able to
 * say; SPEC-GAPS.md lists them. Pure, so the scripted flow can be walked in a test without a browser.
 */
import { AGENT, NEXT_VERSION, PAST_RUNS, RELEASES, UNRELEASED, type Release, type Run } from "./fixtures.ts"

export type Work =
  | { kind: "tool"; id: string; name: string; title: string; status: "running" | "done" | "error"; duration?: string; output?: string }
  | { kind: "reasoning"; id: string; text: string; duration: string }

/** What an agent turn asks of the person, drawn under its text from the shared flow state. */
export type Ask = { kind: "workspace-summary" } | { kind: "plan" } | { kind: "diff" } | { kind: "approval" } | { kind: "suggestions"; items: { id: string; label: string; prompt?: string }[] }

export type Turn = { scope?: "settings" | "releases" } & (
  | { id: string; role: "user"; text: string; time: string }
  | { id: string; role: "assistant"; text: string; status: "streaming" | "complete" | "stopped"; activity?: string; time: string; work: Work[]; ask?: Ask }
)

export type StepStatus = "pending" | "running" | "done" | "failed" | "skipped"
export type Decision = "pending" | "accepted" | "rejected"

/** Where the release flow is. Only one release can be in flight in the pilot. */
export type Phase = "idle" | "planning" | "plan" | "notes" | "review" | "approval" | "publishing" | "live" | "declined"

export type State = {
  releases: Release[]
  runs: Run[]
  turns: Turn[]
  phase: Phase
  plan: { draft: boolean; steps: { id: string; label: string; description?: string; status: StepStatus }[] }
  decisions: Record<string, Decision>
  approval: "pending" | "approved" | "denied"
}

export const RUN_ID = "release-next"

export const PLAN_STEPS: State["plan"]["steps"] = [
  { id: "notes", label: "Group the 14 changes into release notes", status: "pending" },
  { id: "bump", label: `Bump the version to ${NEXT_VERSION} and update the changelog`, description: "You review the change first.", status: "pending" },
  { id: "publish", label: "Publish to production", description: "Waits for your approval.", status: "pending" },
]

export const initialState = (): State => ({
  releases: RELEASES,
  runs: PAST_RUNS,
  turns: [],
  phase: "idle",
  plan: { draft: true, steps: PLAN_STEPS },
  decisions: {},
  approval: "pending",
})

export type Action =
  | { type: "say"; id: string; text: string; time: string; scope?: "settings" | "releases" }
  | { type: "agentStart"; id: string; time: string; activity?: string; scope?: "settings" | "releases" }
  | { type: "activity"; id: string; activity: string }
  | { type: "work"; id: string; work: Work }
  | { type: "append"; id: string; text: string }
  | { type: "ask"; id: string; ask: Ask }
  | { type: "finish"; id: string }
  | { type: "stop" }
  | { type: "phase"; phase: Phase }
  | { type: "planRun" }
  | { type: "step"; step: string; status: StepStatus }
  | { type: "decide"; hunk: string; decision: Decision }
  | { type: "approval"; status: "approved" | "denied" }
  | { type: "release"; release: Partial<Release> & { id: string } }
  | { type: "run"; run: Partial<Run> & { id: string } }
  | { type: "flowReset" }
  | { type: "reset" }
  | { type: "workspaceChatReset" }

const upsert = <T extends { id: string }>(list: T[], item: Partial<T> & { id: string }, fresh: () => T, first = true): T[] => {
  const at = list.findIndex((x) => x.id === item.id)
  if (at === -1) return first ? [{ ...fresh(), ...item }, ...list] : [...list, { ...fresh(), ...item }]
  return list.map((x, i) => (i === at ? { ...x, ...item } : x))
}

const onTurn = (s: State, id: string, f: (t: Extract<Turn, { role: "assistant" }>) => Extract<Turn, { role: "assistant" }>): State => ({
  ...s,
  turns: s.turns.map((t) => (t.id === id && t.role === "assistant" ? f(t) : t)),
})

export function reduce(s: State, a: Action): State {
  switch (a.type) {
    case "say":
      return { ...s, turns: [...s.turns, { id: a.id, role: "user", text: a.text, time: a.time, scope: a.scope ?? "releases" }] }
    case "agentStart":
      return { ...s, turns: [...s.turns, { id: a.id, role: "assistant", text: "", status: "streaming", scope: a.scope ?? "releases", time: a.time, work: [], ...(a.activity ? { activity: a.activity } : {}) }] }
    case "activity":
      return onTurn(s, a.id, (t) => ({ ...t, activity: a.activity }))
    case "work":
      return onTurn(s, a.id, (t) => ({ ...t, work: t.work.some((w) => w.id === a.work.id) ? t.work.map((w) => (w.id === a.work.id ? a.work : w)) : [...t.work, a.work] }))
    case "append":
      return onTurn(s, a.id, (t) => ({ ...t, text: t.text + a.text }))
    case "ask":
      return onTurn(s, a.id, (t) => ({ ...t, ask: a.ask }))
    case "finish":
      return onTurn(s, a.id, ({ activity: _activity, ...t }) => ({ ...t, status: "complete" }))
    case "stop": {
      // Stop ends whatever the agent is writing and steps the flow back to the last point the person can pick up
      // from: reading the changes goes back to nothing, writing the release goes back to the plan.
      const stopped = {
        ...s,
        turns: s.turns.map((t) => (t.role === "assistant" && t.status === "streaming" ? { ...t, status: "stopped" as const, work: t.work.map((w) => (w.kind === "tool" && w.status === "running" ? { ...w, status: "error" as const, output: "Stopped" } : w)) } : t)),
      }
      if (s.phase === "planning") return { ...stopped, phase: "idle", runs: s.runs.filter((r) => r.id !== RUN_ID) }
      if (s.phase === "notes")
        return {
          ...stopped,
          phase: "plan",
          plan: { draft: true, steps: PLAN_STEPS },
          releases: s.releases.filter((r) => r.id !== NEXT_VERSION),
          runs: s.runs.map(({ progress: _progress, ...r }) => (r.id === RUN_ID ? { ...r, status: "waiting" as const, detail: "Stopped. Waiting for you to start again" } : { ...r, ...(_progress ? { progress: _progress } : {}) })),
        }
      return stopped
    }
    case "phase":
      return { ...s, phase: a.phase }
    case "planRun":
      return { ...s, plan: { ...s.plan, draft: false } }
    case "step":
      return { ...s, plan: { ...s.plan, steps: s.plan.steps.map((x) => (x.id === a.step ? { ...x, status: a.status } : x)) } }
    case "decide":
      return { ...s, decisions: { ...s.decisions, [a.hunk]: a.decision } }
    case "approval":
      return { ...s, approval: a.status }
    case "release":
      return { ...s, releases: upsert(s.releases, a.release, () => ({ id: a.release.id, version: a.release.id, status: "draft", date: "Today", author: AGENT, changes: UNRELEASED })) }
    case "run":
      return { ...s, runs: upsert(s.runs, a.run, () => ({ id: a.run.id, title: a.run.id, status: "running" })) }
    case "flowReset":
      // Drafting again starts a fresh plan. The cards of the earlier attempt read the one shared flow, so they go;
      // their text stays.
      return {
        ...s,
        plan: { draft: true, steps: PLAN_STEPS },
        decisions: {},
        approval: "pending",
        releases: s.releases.filter((r) => r.id !== NEXT_VERSION),
        turns: s.turns.map((t) => (t.role === "assistant" && t.ask && t.ask.kind !== "suggestions" && t.ask.kind !== "workspace-summary" ? (({ ask: _ask, ...rest }) => rest)(t) : t)),
      }
    case "workspaceChatReset":
      return { ...s, turns: s.turns.filter((t) => t.scope !== "settings") }
    case "reset":
      // A new chat starts the conversation over; a release that went live stays live.
      return s.phase === "live"
        ? { ...initialState(), turns: s.turns.filter((t) => t.scope === "settings"), releases: s.releases, runs: s.runs }
        : { ...initialState(), turns: s.turns.filter((t) => t.scope === "settings"), runs: s.runs.filter((r) => r.id !== RUN_ID) }
  }
}
