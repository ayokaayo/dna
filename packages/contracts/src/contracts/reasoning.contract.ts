import { z } from "zod"
import { defineContract } from "../define.ts"

export const ReasoningContract = defineContract({
  id: "dna.reasoning",
  name: "Reasoning",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "An agent's thinking, folded under one line: Thinking while it lasts, then Thought for 12s. Opened, it reads as quiet text beside a rule.",
    useWhen: ["a model that shares its reasoning before it answers"],
    avoidWhen: [
      { case: "a tool the agent used", use: "dna.tool-call" },
      { case: "steps the agent will take", use: "dna.plan" },
    ],
  },
  props: z.object({
    text: z.string().max(40000).default("").describe("The reasoning; a blank line starts a paragraph"),
    status: z.enum(["thinking", "done"]).default("done"),
    duration: z.string().min(1).max(12).optional().describe("How long it thought, formatted: 12s"),
    defaultExpanded: z.boolean().default(false),
  }),
  events: { toggle: { description: "Opened or closed", payload: "boolean" } },
  ghost: () => ({ kind: "text", style: "label.md", width: "short" }),
  a11y: {
    accessibleName: "none",
    notes: ["The line is a disclosure button. While thinking it is a polite status, so the change to Thought for 12s is read once."],
  },
  examples: [
    { name: "Done", props: { duration: "12s", text: "The person wants the dashboard faster on phones. The metrics row measures each cell, so the grid lays out twice.\n\nFixing the columns below medium removes the second pass." } },
    { name: "Thinking", props: { status: "thinking", text: "Reading the Grid contract" } },
    { name: "Open", props: { duration: "4s", defaultExpanded: true, text: "Two of the three screens already use Section, so only the dashboard needs it." } },
  ],
})
