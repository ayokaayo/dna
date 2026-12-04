/** Walks the scripted release flow through the reducer, beat by beat, with no browser and no timers. */
import { describe, expect, it } from "vitest"
import { afterReview, decline, publish, respond, runPlan, HUNKS, type Beat } from "../src/agent.ts"
import { NEXT_VERSION } from "../src/fixtures.ts"
import { initialState, reduce, RUN_ID, type State } from "../src/state.ts"

const play = (s: State, beats: Beat[]) => beats.reduce((acc, b) => (b.action ? reduce(acc, b.action) : acc), s)
const say = (s: State, text: string) => play(reduce(s, { type: "say", id: `u-${text}`, text, time: "10:00" }), respond(text, s))
const decideAll = (s: State, decision: "accepted" | "rejected", except: Record<string, "accepted" | "rejected"> = {}) =>
  HUNKS.reduce((acc, h) => reduce(acc, { type: "decide", hunk: h.id, decision: except[h.id] ?? decision }), s)
const run = (s: State) => s.runs.find((r) => r.id === RUN_ID)

describe("release flow", () => {
  it("drafts, reviews, approves and goes live", () => {
    let s = say(initialState(), "Draft the 2.5 release")
    expect(s.phase).toBe("plan")
    expect(s.plan.draft).toBe(true)
    expect(run(s)?.status).toBe("waiting")
    expect(s.turns.at(-1)).toMatchObject({ role: "assistant", status: "complete", ask: { kind: "plan" } })

    s = play(s, runPlan())
    expect(s.phase).toBe("review")
    expect(s.plan.steps.map((x) => x.status)).toEqual(["done", "running", "pending"])
    expect(s.releases.find((r) => r.id === NEXT_VERSION)?.status).toBe("draft")

    s = decideAll(s, "accepted", { notice: "rejected" })
    s = play(s, afterReview(s.decisions))
    expect(s.phase).toBe("approval")
    expect(s.turns.at(-1)).toMatchObject({ ask: { kind: "approval" } })
    expect(s.turns.at(-1)?.text).toContain("left out maintenance notice")

    s = play(s, publish())
    expect(s.phase).toBe("live")
    expect(s.approval).toBe("approved")
    expect(s.releases.find((r) => r.id === NEXT_VERSION)?.status).toBe("live")
    expect(s.releases.find((r) => r.id === "2.4.1")?.status).toBe("superseded")
    expect(run(s)).toMatchObject({ status: "done", progress: { done: 3, total: 3 } })
    expect(s.turns.every((t) => t.role === "user" || t.status === "complete")).toBe(true)
  })

  it("stops before publishing when the version change is rejected, and when publishing is denied", () => {
    let s = play(say(initialState(), "draft the release"), runPlan())
    s = decideAll(s, "accepted", { version: "rejected" })
    const rejected = play(s, afterReview(s.decisions))
    expect(rejected.phase).toBe("declined")
    expect(run(rejected)?.status).toBe("stopped")

    s = play(decideAll(s, "accepted"), afterReview(decideAll(s, "accepted").decisions))
    const denied = play(s, decline())
    expect(denied.phase).toBe("declined")
    expect(denied.approval).toBe("denied")
    expect(denied.releases.find((r) => r.id === NEXT_VERSION)?.status).toBe("draft")
  })

  it("stop steps back to where the person can pick up, and drafting again starts clean", () => {
    let s = say(initialState(), "Draft the 2.5 release")
    // Halfway through writing the notes.
    const beats = runPlan()
    s = play(s, beats.slice(0, 12))
    expect(s.phase).toBe("notes")
    s = reduce(s, { type: "stop" })
    expect(s.phase).toBe("plan")
    expect(s.plan.draft).toBe(true)
    expect(s.turns.some((t) => t.role === "assistant" && t.status === "stopped")).toBe(true)
    expect(run(s)?.status).toBe("waiting")

    s = play(s, runPlan())
    s = play(decideAll(s, "accepted", { version: "rejected" }), afterReview({ version: "rejected" }))
    s = say(s, "Draft the 2.5 release")
    expect(s.phase).toBe("plan")
    expect(s.decisions).toEqual({})
    expect(s.turns.filter((t) => t.role === "assistant" && t.ask?.kind === "plan")).toHaveLength(1)
  })

  it("answers what it knows and steers the rest back to releases", () => {
    const s = say(initialState(), "What's the weather?")
    expect(s.phase).toBe("idle")
    expect(s.turns.at(-1)?.text).toContain("Draft the 2.5 release")
    expect(say(initialState(), "Why was 2.3.2 rolled back?").turns.at(-1)?.text).toContain("PDF renderer")
  })
})
