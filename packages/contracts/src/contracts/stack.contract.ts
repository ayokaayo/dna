import { z } from "zod"
import { defineContract } from "../define.ts"
import { Space } from "../tokens.ts"

export const StackContract = defineContract({
  id: "dna.stack",
  name: "Stack",
  layer: "atom",
  status: "stable",
  since: "0.1.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Lays out children in one direction with token spacing between them.",
    useWhen: ["arranging items in a row or column", "spacing form fields", "grouping buttons"],
    avoidWhen: [
      { case: "two-dimensional layouts", use: "dna.grid" },
      { case: "adding a background, border or radius", use: "dna.surface" },
    ],
  },
  props: z.object({
    direction: z.enum(["row", "column"]).default("column"),
    gap: Space.default("md"),
    padding: Space.default("none"),
    align: z.enum(["start", "center", "end", "stretch", "baseline"]).default("stretch"),
    justify: z.enum(["start", "center", "end", "between"]).default("start"),
    wrap: z.boolean().default(false),
    maxWidth: z.enum(["none", "md"]).default("none").describe("md: cap to size.content.md for readable forms and prose, shrinking to fit the available width. none: no cap"),
    grow: z.boolean().default(false).describe("Fill the remaining space of the parent stack"),
  }),
  slots: { default: { description: "Items to lay out", accepts: "any" } },
  ghost: () => ({ kind: "frame" }),
  a11y: { accessibleName: "none", notes: ["Purely visual; adds no role."] },
  examples: [
    { name: "Reading width", props: { gap: "lg", maxWidth: "md" } },
    { name: "Column", props: { gap: "sm" } },
    { name: "Toolbar row", props: { direction: "row", gap: "xs", align: "center", justify: "end" } },
  ],
})
