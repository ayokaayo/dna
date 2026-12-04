import { z } from "zod"
import { defineContract } from "../define.ts"

const Bar = z
  .object({
    label: z.string().min(1).max(12).describe("The bar's axis label, such as a day number"),
    value: z.number().min(0),
    target: z.number().min(0).optional().describe("This bar's own target, over the chart's"),
  })
  .strict()

export const BarChartContract = defineContract({
  id: "dna.bar-chart",
  name: "BarChart",
  layer: "molecule",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web"],
  intent: {
    purpose:
      "Values side by side as bars, with an optional target line. A bar short of its target is hatched in the danger colour with a mark under it, so a shortfall shows without relying on colour. Built from plain elements; no chart library.",
    useWhen: ["coverage per day against what is needed", "a small comparison of a few to a few dozen values"],
    avoidWhen: [
      { case: "a trend in a line of text or a table cell", use: "dna.sparkline" },
      { case: "exact numbers to read and compare", use: "dna.table" },
    ],
  },
  props: z.object({
    label: z.string().min(1).max(80).describe("Names the chart; read before its values"),
    bars: z.array(Bar).min(1).max(62),
    target: z.number().min(0).optional().describe("A line across the chart; bars under it are short"),
    max: z.number().positive().optional().describe("The top of the scale; the largest value or target when unset"),
    unit: z.string().min(1).max(16).optional().describe("Read after each value, such as nurses"),
    height: z.enum(["sm", "md", "lg"]).default("md").describe("Two, three or five large controls tall"),
    showValues: z.boolean().default(false).describe("Writes each value above its bar"),
    showLabels: z.boolean().default(true).describe("Writes each bar's label under it"),
  }),
  ghost: (p) => ({ kind: "box", width: "fill", height: { control: "lg", times: p.height === "sm" ? 2 : p.height === "md" ? 3 : 5 }, radius: "md" }),
  a11y: {
    role: "figure",
    accessibleName: "required",
    notes: ["The drawing is hidden from screen readers; a visually hidden table under it reads each bar's label, value, target and whether it is short."],
  },
  examples: [
    {
      name: "Night coverage",
      props: {
        label: "Night coverage, December 1 to 14",
        unit: "nurses",
        target: 3,
        bars: [3, 3, 2, 3, 3, 4, 3, 3, 3, 1, 3, 3, 3, 3].map((value, i) => ({ label: String(i + 1), value })),
      },
    },
    {
      name: "Values shown",
      props: {
        label: "Open incidents by type",
        height: "sm",
        showValues: true,
        bars: [
          { label: "Sick", value: 5 },
          { label: "Demand", value: 2 },
          { label: "Training", value: 1 },
        ],
      },
    },
  ],
})
