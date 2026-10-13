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
  }),
  slots: { default: { description: "Grid cells, one per child", accepts: "any" } },
  ghost: () => ({ kind: "frame" }),
  a11y: { accessibleName: "none" },
  examples: [
    { name: "Three columns", description: "Reflows to two columns, then one, as its container narrows.", props: { columns: 3, gap: "lg" } },
    { name: "Fixed columns", description: "Keeps its columns at every width, for small cells such as icons.", props: { columns: 4, gap: "sm", reflow: false } },
  ],
})
