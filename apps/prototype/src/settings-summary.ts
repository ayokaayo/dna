import { validateScreen, type ScreenSpec } from "@dna/contracts"
import type { Workspace } from "./settings.ts"

export const baseline: ScreenSpec = { version: 1, root: { type: "Stack", slots: { default: [] } } }

/** Deliberate host-side binding, not an expression language or spec runtime. */
export function buildSummary(saved: Workspace): ScreenSpec {
  return {
    version: 1,
    root: {
      type: "Stack",
      slots: { default: [{
        type: "Card",
        props: { title: "Workspace summary", description: "Your last saved settings in this session.", level: 2 },
        slots: { default: [
          { type: "Text", props: { style: "heading.sm", truncate: "end" }, slots: { default: saved.name } },
          { type: "Text", props: { color: "muted", truncate: "end" }, slots: { default: `meridian.example/${saved.slug}` } },
          { type: "Text", slots: { default: saved.access === "invite" ? "Invite only" : "Anyone in the workspace" } },
        ] },
      }] },
    },
  }
}

export function summaryRegion(candidate: ScreenSpec, decision: "pending" | "accepted" | "rejected") {
  const issues = validateScreen(candidate)
  return { spec: decision === "accepted" && !issues.length ? candidate : baseline, issues }
}

/** One insertion, with lines generated from the exact runtime node being reviewed. */
export function summaryLines(candidate: ScreenSpec) {
  if (summaryRegion(candidate, "accepted").issues.length) return []
  const nodes = candidate.root.slots?.default
  return [
    { kind: "context" as const, text: '"root": { "type": "Stack", "slots": { "default": [' },
    ...JSON.stringify(Array.isArray(nodes) ? nodes[0] : null, null, 2).split("\n").map((text) => ({ kind: "add" as const, text })),
    { kind: "context" as const, text: "] } }" },
  ]
}
