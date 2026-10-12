import { z } from "zod"
import { defineContract } from "../define.ts"

export const DividerContract = defineContract({
  id: "dna.divider",
  name: "Divider",
  layer: "primitive",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A 1px line that separates groups of content, across or down. It owns no spacing: the surrounding Stack's gap sets the room around it.",
    useWhen: ["between groups in a list or panel", "between items in a toolbar or bar, vertically"],
    avoidWhen: [
      { case: "adding room between items", use: "dna.stack" },
      { case: "framing a whole block", use: "dna.surface" },
    ],
  },
  props: z.object({
    orientation: z.enum(["horizontal", "vertical"]).default("horizontal").describe("Horizontal spans the width; vertical spans the height of its row"),
    emphasis: z
      .enum(["subtle", "strong"])
      .default("subtle")
      .describe("Subtle uses border.default for ordinary grouping; strong uses border.strong, which meets 3:1, for a boundary that must be seen"),
    decorative: z.boolean().default(false).describe("True hides it from screen readers, for lines that only decorate and do not mark a new group"),
  }),
  ghost: () => ({ kind: "frame" }),
  a11y: {
    role: "separator",
    accessibleName: "none",
    notes: ["Announced as a separator with its orientation unless decorative."],
  },
  examples: [
    { name: "Subtle", props: {} },
    { name: "Strong", props: { emphasis: "strong" } },
    { name: "Vertical", props: { orientation: "vertical" } },
  ],
})
