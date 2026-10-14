/**
 * The scripted agent. Nothing here is a model: every answer is a list of beats, each an action to apply after a
 * pause, so the flow looks and feels like an agent working (streaming text, tool calls, waiting on the person).
 */
import { DRAFT_NOTES, NEXT_VERSION, UNRELEASED } from "./fixtures.ts"
import { RUN_ID, type Action, type Decision, type State } from "./state.ts"

/** An action after `after` ms (counted from the previous beat), or a side effect the app performs. */
export type Beat = { after: number; action?: Action; effect?: "published" }

let count = 0
const nextId = (prefix: string) => `${prefix}-${++count}`
export const clock = () => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date())

const at = (after: number, action: Action): Beat => ({ after, action })

/** Text arrives a few words at a time, the way a model streams. */
function stream(id: string, text: string): Beat[] {
  const words = text.match(/\S+\s*/g) ?? []
  const beats: Beat[] = []
  for (let i = 0; i < words.length; i += 3) beats.push(at(i === 0 ? 250 : 45, { type: "append", id, text: words.slice(i, i + 3).join("") }))
  return beats
}

/** One short answer with nothing else to it. */
function answer(text: string): Beat[] {
  const id = nextId("turn")
  return [at(150, { type: "agentStart", id, time: clock(), activity: "Thinking" }), ...stream(id, text), at(50, { type: "finish", id })]
}

const RELEASE_ASK = /release|draft|ship|2\.5|notes/i

/** What the agent does with a message the person typed or picked. */
export function respond(text: string, s: State): Beat[] {
  if (RELEASE_ASK.test(text) && !/post|translate|watch/i.test(text)) {
    if (s.phase === "idle" || s.phase === "declined") return draftRelease()
    if (s.phase === "live") return answer(`${NEXT_VERSION} is already live. The next release starts once something new merges into main.`)
    return answer(`The ${NEXT_VERSION} release is already under way; it's waiting on you above.`)
  }
  if (/last week|shipped|2\.4/i.test(text))
    return answer("Last week was **2.4.1**, a patch on 8 Oct: the payments page failed for teams with more than 50 invoices, and the export menu that 2.4.0 hid is back. It has been live for six days with no change in error rates.")
  if (/roll|2\.3\.2|why/i.test(text))
    return answer("**2.3.2** was rolled back the same day. Its new PDF renderer timed out on invoices over 40 pages, so Norma reverted it and the old renderer is still in use.")
  if (/post|slack|#releases/i.test(text)) return answer("Posting needs a Slack connection, which this pilot doesn't have. In the product it would be one more approval card, like the one for publishing.")
  if (/translate|portuguese/i.test(text)) return answer("The translation service is the one that failed for 2.4.1, and this pilot has no real one. You'll find that run in Agents.")
  if (/watch|error/i.test(text)) return answer("I'm watching error rates for the next hour. You'll see it in Agents, and I'll only come back if something moves.")
  return answer(`In this pilot I only know how to put together the next release. Try **Draft the ${NEXT_VERSION.replace(/\.0$/, "")} release**.`)
}

/** Reads what merged, then proposes a plan the person starts. */
export function draftRelease(): Beat[] {
  const id = nextId("turn")
  const counts = (kind: string) => UNRELEASED.filter((c) => c.kind === kind).length
  return [
    at(0, { type: "flowReset" }),
    at(0, { type: "phase", phase: "planning" }),
    at(150, { type: "agentStart", id, time: clock(), activity: "Reading merged pull requests" }),
    at(0, { type: "run", run: { id: RUN_ID, title: `Draft the ${NEXT_VERSION} release`, status: "running", detail: "Reading merged pull requests", updated: "now", release: NEXT_VERSION } }),
    at(300, { type: "work", id, work: { kind: "tool", id: "prs", name: "list_pull_requests", title: "Reading pull requests merged since 2.4.1", status: "running" } }),
    at(1100, {
      type: "work",
      id,
      work: { kind: "tool", id: "prs", name: "list_pull_requests", title: `Read ${UNRELEASED.length} pull requests merged since 2.4.1`, status: "done", duration: "0.9s", output: `${counts("feature")} features, ${counts("fix")} fixes, ${counts("chore")} chores` },
    }),
    at(200, { type: "activity", id, activity: "Checking CI on main" }),
    at(0, { type: "work", id, work: { kind: "tool", id: "ci", name: "get_checks", title: "Checking CI on main", status: "running" } }),
    at(800, { type: "work", id, work: { kind: "tool", id: "ci", name: "get_checks", title: "Checked CI on main", status: "done", duration: "0.4s", output: "All 6 checks pass on a1f3c9e" } }),
    at(200, {
      type: "work",
      id,
      work: { kind: "reasoning", id: "why", duration: "2s", text: "2.4.1 was a patch. Three features merged since, so this is a minor release, not another patch.\n\nThe billing endpoint removal is a chore, but customers on the old API would notice it, so it belongs in the notes." },
    }),
    ...stream(id, `Since 2.4.1, ${UNRELEASED.length} pull requests merged: ${counts("feature")} features, ${counts("fix")} fixes and ${counts("chore")} chores, and main is green. With new features this is a minor release, **${NEXT_VERSION}**. Here's how I'd put it together:`),
    at(100, { type: "ask", id, ask: { kind: "plan" } }),
    at(0, { type: "finish", id }),
    at(0, { type: "phase", phase: "plan" }),
    at(0, { type: "run", run: { id: RUN_ID, status: "waiting", detail: "Waiting for you to start the plan", updated: "now" } }),
  ]
}

/** Run pressed: write the notes, then propose the version change for review. */
export function runPlan(): Beat[] {
  const notes = nextId("turn")
  const bump = nextId("turn")
  return [
    at(0, { type: "planRun" }),
    at(0, { type: "phase", phase: "notes" }),
    at(0, { type: "step", step: "notes", status: "running" }),
    at(0, { type: "run", run: { id: RUN_ID, status: "running", detail: "Writing release notes", progress: { done: 0, total: 3 }, updated: "now" } }),
    at(200, { type: "agentStart", id: notes, time: clock(), activity: "Writing release notes" }),
    ...stream(notes, `Here are the notes, grouped for customers rather than by pull request:\n\n${DRAFT_NOTES}`),
    at(100, { type: "finish", id: notes }),
    at(0, { type: "step", step: "notes", status: "done" }),
    at(0, { type: "release", release: { id: NEXT_VERSION, status: "draft", notes: DRAFT_NOTES } }),
    at(0, { type: "run", run: { id: RUN_ID, detail: "Preparing the version change", progress: { done: 1, total: 3 } } }),
    at(300, { type: "step", step: "bump", status: "running" }),
    at(0, { type: "agentStart", id: bump, time: clock(), activity: "Preparing the version change" }),
    at(200, { type: "work", id: bump, work: { kind: "tool", id: "edit", name: "edit_files", title: "Editing package.json and CHANGELOG.md", status: "running" } }),
    at(1000, { type: "work", id: bump, work: { kind: "tool", id: "edit", name: "edit_files", title: "Edited 3 files", status: "done", duration: "0.7s" } }),
    ...stream(bump, "I've prepared the version, the changelog and the status page notice. Accept or reject each change; I carry on once every one is decided."),
    at(100, { type: "ask", id: bump, ask: { kind: "diff" } }),
    at(0, { type: "finish", id: bump }),
    at(0, { type: "phase", phase: "review" }),
    at(0, { type: "run", run: { id: RUN_ID, status: "waiting", detail: `Waiting for your review of ${HUNKS.length} changes`, updated: "now" } }),
  ]
}

/** The changes the agent proposes, for DiffReview. Ids are what the decisions are keyed by. */
export const DIFF_FILES = [
  {
    path: "package.json",
    hunks: [
      {
        id: "version",
        header: "Version",
        lines: [
          { kind: "context" as const, text: '"name": "meridian-app",' },
          { kind: "remove" as const, text: '"version": "2.4.1",' },
          { kind: "add" as const, text: `"version": "${NEXT_VERSION}",` },
        ],
      },
    ],
  },
  {
    path: "CHANGELOG.md",
    hunks: [
      {
        id: "changelog",
        header: "New entry",
        lines: [
          { kind: "context" as const, text: "# Changelog" },
          { kind: "add" as const, text: `## ${NEXT_VERSION} · ${new Date().toISOString().slice(0, 10)}` },
          { kind: "add" as const, text: "- Saved filters, CSV export for invoices, dark mode in the client portal" },
          { kind: "add" as const, text: "- 8 fixes, including invoice rounding in EUR and session warnings" },
          { kind: "add" as const, text: "- Removed: the legacy billing endpoint (/v1/billing)" },
        ],
      },
    ],
  },
  {
    path: "status-page.yml",
    hunks: [
      {
        id: "notice",
        header: "Maintenance notice",
        lines: [
          { kind: "remove" as const, text: "notice: null" },
          { kind: "add" as const, text: `notice: "Meridian ${NEXT_VERSION} rolls out today. No downtime expected."` },
        ],
      },
    ],
  },
]
export const HUNKS = DIFF_FILES.flatMap((f) => f.hunks.map((h) => ({ id: h.id, label: h.header })))

/** Every change decided: go on to approval, or stop if the version itself was rejected. */
export function afterReview(decisions: Record<string, Decision>): Beat[] {
  const id = nextId("turn")
  const left = HUNKS.filter((h) => decisions[h.id] === "rejected")
  if (decisions.version === "rejected")
    return [
      at(0, { type: "step", step: "bump", status: "failed" }),
      at(0, { type: "step", step: "publish", status: "skipped" }),
      at(0, { type: "phase", phase: "declined" }),
      at(0, { type: "run", run: { id: RUN_ID, status: "stopped", detail: "Version change rejected", updated: "now" } }),
      at(150, { type: "agentStart", id, time: clock() }),
      ...stream(id, `Without the version bump there's nothing to publish, so I've stopped here. The ${NEXT_VERSION} notes stay as a draft in Releases; ask me to draft the release again when you're ready.`),
      at(50, { type: "finish", id }),
    ]
  const kept = left.length === 0 ? "All three changes are in." : `I left out ${left.map((h) => h.label.toLowerCase()).join(" and ")}, as you asked.`
  return [
    at(0, { type: "step", step: "bump", status: "done" }),
    at(0, { type: "run", run: { id: RUN_ID, status: "waiting", detail: "Waiting for approval to publish", progress: { done: 2, total: 3 }, updated: "now" } }),
    at(150, { type: "agentStart", id, time: clock() }),
    ...stream(id, `${kept} Last step: publishing ${NEXT_VERSION} to production. It reaches every customer at once, so I need your go-ahead.`),
    at(100, { type: "ask", id, ask: { kind: "approval" } }),
    at(0, { type: "finish", id }),
    at(0, { type: "phase", phase: "approval" }),
  ]
}

/** Approved: deploy, check, and go live. */
export function publish(): Beat[] {
  const id = nextId("turn")
  return [
    at(0, { type: "approval", status: "approved" }),
    at(0, { type: "phase", phase: "publishing" }),
    at(0, { type: "step", step: "publish", status: "running" }),
    at(0, { type: "release", release: { id: NEXT_VERSION, status: "publishing" } }),
    at(0, { type: "run", run: { id: RUN_ID, status: "running", detail: "Publishing to production", updated: "now" } }),
    at(200, { type: "agentStart", id, time: clock(), activity: `Deploying ${NEXT_VERSION}` }),
    at(200, { type: "work", id, work: { kind: "tool", id: "deploy", name: "deploy", title: "Deploying to production", status: "running" } }),
    at(2200, { type: "work", id, work: { kind: "tool", id: "deploy", name: "deploy", title: `Deployed ${NEXT_VERSION} to production`, status: "done", duration: "1m 12s", output: "3 of 3 regions healthy" } }),
    at(100, { type: "activity", id, activity: "Checking error rates" }),
    at(0, { type: "work", id, work: { kind: "tool", id: "errors", name: "query_metrics", title: "Checking error rates", status: "running" } }),
    at(1000, { type: "work", id, work: { kind: "tool", id: "errors", name: "query_metrics", title: "Checked error rates", status: "done", duration: "0.6s", output: "0.12% (was 0.14%)" } }),
    ...stream(id, `**Meridian ${NEXT_VERSION} is live** in all three regions, and error rates haven't moved.`),
    at(0, { type: "step", step: "publish", status: "done" }),
    at(0, { type: "release", release: { id: "2.4.1", status: "superseded" } }),
    at(0, { type: "release", release: { id: NEXT_VERSION, status: "live", date: "Today" } }),
    at(0, { type: "run", run: { id: RUN_ID, status: "done", detail: `Published ${NEXT_VERSION}`, progress: { done: 3, total: 3 }, updated: "now" } }),
    at(0, { type: "phase", phase: "live" }),
    at(100, {
      type: "ask",
      id,
      ask: {
        kind: "suggestions",
        items: [
          { id: "post", label: "Post the notes to #releases" },
          { id: "translate", label: "Translate the notes to Portuguese" },
          { id: "watch", label: "Watch error rates for an hour" },
        ],
      },
    }),
    at(0, { type: "finish", id }),
    { after: 0, effect: "published" },
  ]
}

/** Denied: stop before publishing and keep the draft. */
export function decline(): Beat[] {
  const id = nextId("turn")
  return [
    at(0, { type: "approval", status: "denied" }),
    at(0, { type: "step", step: "publish", status: "skipped" }),
    at(0, { type: "phase", phase: "declined" }),
    at(0, { type: "run", run: { id: RUN_ID, status: "stopped", detail: "You declined publishing", updated: "now" } }),
    at(150, { type: "agentStart", id, time: clock() }),
    ...stream(id, `Understood, I won't publish. ${NEXT_VERSION} stays a draft in Releases with its notes and changelog, so it's ready whenever you are.`),
    at(50, { type: "finish", id }),
  ]
}
