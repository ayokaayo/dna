import { describe, expect, it } from "vitest"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { SummaryDecision } from "../src/WorkspaceSummaryRequest.tsx"
import { initialState, reduce } from "../src/state.ts"
import { buildSummary, summaryLines, summaryRegion } from "../src/settings-summary.ts"
import { parse, href } from "../src/router.ts"

const saved = { name: "Studio kaayo", slug: "studio", access: "invite" as const }
describe("reviewed workspace structure", () => {
  it("previews the validated card before accepting without applying it to settings", () => {
    const candidate = buildSummary(saved)
    const html = renderToStaticMarkup(createElement(SummaryDecision, { candidate, decision: "pending", onDecide: () => {} }))
    expect(html).toContain("Preview")
    expect(html).toContain('data-dna="Card"')
    expect(html).toContain("Studio kaayo")
    expect(html).toContain("Not added yet")
    expect(summaryRegion(candidate, "pending").spec.root.slots?.default).toEqual([])
  })
  it("renders the actual validated candidate only when accepted", () => {
    const candidate = buildSummary(saved)
    expect(summaryRegion(candidate, "accepted").spec.root.slots?.default).toHaveLength(1)
    expect(JSON.stringify(summaryRegion(candidate, "accepted"))).toContain("Studio kaayo")
    expect(summaryRegion(candidate, "rejected").spec.root.slots?.default).toEqual([])
    expect(summaryRegion(candidate, "pending").spec.root.slots?.default).toEqual([])
  })
  it("refuses an invalid candidate before it can be rendered", () => {
    const candidate = buildSummary(saved)
    candidate.root.type = "InventedComponent"
    const result = summaryRegion(candidate, "accepted")
    expect(result.issues).toHaveLength(1)
    expect(result.spec.root.slots?.default).toEqual([])
    const html = renderToStaticMarkup(createElement(SummaryDecision, { candidate, decision: "pending", onDecide: () => {} }))
    expect(html).toContain('role="alert"')
    expect(html).toContain("Summary couldn&#x27;t be added")
    expect(html).not.toContain('data-dna="DiffReview"')
  })
  it("uses saved data when rebuilding the candidate", () => {
    expect(JSON.stringify(buildSummary({ ...saved, name: "New saved name", access: "workspace" }))).toContain("New saved name")
    expect(JSON.stringify(buildSummary(saved))).toContain("Invite only")
  })
  it("preserves the workspace request when a release restarts", () => {
    let state = initialState()
    state = reduce(state, { type: "agentStart", id: "summary", time: "10:00" })
    state = reduce(state, { type: "ask", id: "summary", ask: { kind: "workspace-summary" } })
    state = reduce(state, { type: "flowReset" })
    expect(state.turns[0]).toMatchObject({ ask: { kind: "workspace-summary" } })
  })
  it("reviews exactly the inserted runtime node", () => {
    const candidate = buildSummary(saved)
    const nodes = candidate.root.slots?.default
    expect(summaryLines(candidate).filter((l) => l.kind === "add").map((l) => l.text).join("\n")).toBe(JSON.stringify(Array.isArray(nodes) ? nodes[0] : null, null, 2))
  })
  it("round-trips a directly linked settings route", () => {
    expect(parse("#/settings")).toEqual({ name: "settings" })
    expect(href({ name: "settings" })).toBe("#/settings")
  })
})
