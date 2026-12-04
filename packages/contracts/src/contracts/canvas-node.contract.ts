import { z } from "zod"
import { defineContract } from "../define.ts"
import { Tone } from "../tokens.ts"

export const CANVAS_NODE_KINDS = ["screen", "flow", "decision", "state", "doc", "alternative"] as const

export const CanvasNodeContract = defineContract({
  id: "dna.canvas-node",
  name: "CanvasNode",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web"],
  intent: {
    purpose:
      "One box on a presentation canvas: a screen, a step of a flow, a decision, a system state, a document or an alternative direction, with its title, a short description, an optional picture and links that open in their own tab. The canvas library (such as React Flow) places it and draws its handles and edges; this draws the node.",
    useWhen: ["a flow diagram or map whose boxes link out to prototypes and documents"],
    avoidWhen: [
      { case: "a card in a page layout", use: "dna.card" },
      { case: "a step indicator", use: "dna.tabs (progress)" },
    ],
  },
  props: z.object({
    kind: z.enum(CANVAS_NODE_KINDS).default("screen").describe("Sets the node's mark and edge: decision has a strong edge, alternative a dashed one, state is filled"),
    title: z.string().min(1).max(60),
    eyebrow: z.string().min(1).max(32).optional().describe("A short line over the title, such as Moment 2"),
    description: z.string().min(1).max(200).optional(),
    status: z.object({ label: z.string().min(1).max(24), tone: Tone.default("neutral") }).strict().optional().describe("A badge after the title, such as Draft"),
    thumbnail: z.object({ src: z.string().min(1), alt: z.string().max(120).default("") }).strict().optional().describe("A picture at the top, such as a screenshot of the screen"),
    links: z.array(z.object({ label: z.string().min(1).max(32), href: z.string().min(1) }).strict()).max(3).default([]).describe("Open in a new tab; the first is the node's main link"),
    size: z.enum(["sm", "md"]).default("md").describe("Width: sm is half a small dialog, md a small dialog"),
    height: z.enum(["content", "uniform"]).default("content").describe("Content grows with the node; uniform uses a shared token height for aligned flow diagrams. Keep descriptions short; overflowing content remains scrollable."),
  }),
  ghost: (p) => ({
    kind: "column",
    gap: "xs",
    panel: true,
    children: [
      ...(p.eyebrow ? [{ kind: "text", style: "label.sm", width: "short" } as const] : []),
      { kind: "text", style: "heading.sm", width: "medium" },
      ...(p.description ? [{ kind: "text", style: "body.sm", width: "medium", lines: 2 } as const] : []),
    ],
  }),
  a11y: {
    role: "article",
    accessibleName: "required",
    notes: ["Named by its title. Links say they open in a new tab. The kind is read before the title."],
  },
  examples: [
    {
      name: "Screen with links",
      props: {
        kind: "screen",
        eyebrow: "Moment 1",
        title: "Report an absence",
        description: "The manager logs a sick leave and sees which shifts it leaves open.",
        status: { label: "Prototype", tone: "info" },
        links: [
          { label: "Open prototype", href: "https://bloc.miguelangelo.tech/prototype/incident" },
          { label: "Notes", href: "https://bloc.miguelangelo.tech/docs/incident" },
        ],
      },
    },
    { name: "Decision", props: { kind: "decision", title: "Is a nurse free on that shift?", size: "sm" } },
    { name: "Alternative", props: { kind: "alternative", eyebrow: "Direction B", title: "Swap marketplace", description: "Nurses offer and claim shifts; the manager approves." } },
    { name: "State", props: { kind: "state", title: "Plan at risk", size: "sm", status: { label: "1 gap", tone: "danger" } } },
  ],
})
