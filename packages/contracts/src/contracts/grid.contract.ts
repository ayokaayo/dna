import { z } from "zod"
import { defineContract } from "../define.ts"
import { Space } from "../tokens.ts"

export const GridContract = defineContract({
  id: "dna.grid",
  name: "Grid",
  layer: "primitive",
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
  }),
  slots: { default: { description: "Grid cells, one per child", accepts: "any" } },
  ghost: () => ({ kind: "frame" }),
  a11y: { accessibleName: "none" },
  examples: [{ name: "Three columns", props: { columns: 3, gap: "lg" } }],
})
