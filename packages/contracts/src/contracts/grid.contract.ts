import { z } from "zod"
import { defineContract } from "../define.ts"
import { Space } from "../tokens.ts"

export const GridContract = defineContract({
  id: "dna.grid",
  name: "Grid",
  layer: "atom",
  status: "experimental",
  since: "0.1.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Lays out children in equal-width columns with token gaps.",
    useWhen: ["card grids", "settings panels with columns", "app launcher icons"],
    avoidWhen: [{ case: "a single row or column", use: "dna.stack" }],
  },
  props: z.object({
    columns: z.number().int().min(1).max(12).default(2),
    gap: Space.default("md"),
    padding: Space.default("none"),
    reflow: z
      .boolean()
      .default(true)
      .describe("Fewer columns in a narrow container, by size class: one below medium (600px), at most two below expanded (840px)"),
    compactColumns: z
      .union([z.literal(1), z.literal(2)])
      .default(1)
      .describe("With reflow, the columns below medium: 2 for small cells such as metrics, which read fine at half a phone's width"),
  }),
  slots: { default: { description: "Grid cells, one per child", accepts: "any" } },
  ghost: () => ({ kind: "frame" }),
  a11y: { accessibleName: "none" },
  examples: [
    { name: "Three columns", description: "Reflows to two columns, then one, as its container narrows.", props: { columns: 3, gap: "lg" } },
    { name: "Small cells", description: "Two columns even on a phone, for metrics and other small figures.", props: { columns: 4, gap: "md", compactColumns: 2 } },
    { name: "Fixed columns", description: "Keeps its columns at every width, for small cells such as icons.", props: { columns: 4, gap: "sm", reflow: false } },
  ],
})
