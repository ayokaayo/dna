import { z } from "zod"
import { defineContract } from "../define.ts"

export const CounterContract = defineContract({
  id: "dna.counter",
  name: "Counter",
  layer: "primitive",
  status: "experimental",
  since: "0.3.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A number in a small circle, such as unread items. It replaces a count in brackets after a label; two or more digits stretch the circle into a pill.",
    useWhen: ["a count after a tab, menu item or heading", "unread or pending items"],
    avoidWhen: [
      { case: "a status or category in words", use: "dna.badge" },
      { case: "a figure that is the point of the screen", use: "dna.text" },
    ],
  },
  props: z.object({
    value: z.number().int().min(0).max(99999),
    max: z.number().int().min(9).max(9999).default(99).describe("Above this the counter shows max+, such as 99+"),
    tone: z.enum(["neutral", "accent", "danger"]).default("neutral").describe("neutral: quiet grey. accent: solid, for what needs attention. danger: solid red, for errors"),
    label: z.string().min(1).max(40).optional().describe("What is counted, read after the number: 12 unread messages"),
  }),
  // A count is data: it draws nothing until it arrives.
  ghost: () => ({ kind: "none" }),
  a11y: {
    accessibleName: "optional",
    notes: ["Read as the full number and its label (120 unread messages), even when it shows 99+."],
  },
  examples: [
    { name: "Neutral", props: { value: 4 } },
    { name: "Accent", props: { value: 12, tone: "accent", label: "unread messages" } },
    { name: "Capped", props: { value: 120, tone: "danger", label: "failed checks" } },
  ],
})
