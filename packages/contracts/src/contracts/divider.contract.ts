import { z } from "zod"
import { defineContract } from "../define.ts"

export const DividerContract = defineContract({
  id: "dna.divider",
  name: "Divider",
  layer: "atom",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A line at the stroke width that separates groups of content, across or down: solid, dotted, dashed, wave or zigzag. It owns no spacing: the surrounding Stack's gap sets the room around it.",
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
    pattern: z
      .enum(["solid", "dotted", "dashed", "wave", "zigzag"])
      .default("solid")
      .describe("How the line is drawn. Dotted and dashed are as thin as solid; wave and zigzag swing six stroke widths, so they take that much room across the line"),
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
    { name: "Dotted", props: { pattern: "dotted" } },
    { name: "Dashed", props: { pattern: "dashed" } },
    { name: "Wave", props: { pattern: "wave", emphasis: "strong" } },
    { name: "Zigzag", props: { pattern: "zigzag", emphasis: "strong" } },
    { name: "Vertical wave", props: { orientation: "vertical", pattern: "wave" } },
  ],
})
