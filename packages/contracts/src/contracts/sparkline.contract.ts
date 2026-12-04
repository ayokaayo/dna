import { z } from "zod"
import { defineContract } from "../define.ts"

export const SparklineContract = defineContract({
  id: "dna.sparkline",
  name: "Sparkline",
  layer: "atom",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web"],
  intent: {
    purpose: "A trend as one line, small enough for a sentence, a card or a table cell, with the last point marked and an optional dashed target line.",
    useWhen: ["the shape of a series matters more than its values, such as coverage over the month next to a total"],
    avoidWhen: [
      { case: "values to compare one by one", use: "dna.bar-chart" },
      { case: "a single number", use: "dna.text" },
    ],
  },
  props: z.object({
    label: z.string().min(1).max(80).describe("Names the trend; the first, last, lowest and highest values are its description"),
    values: z.array(z.number()).min(2).max(120),
    target: z.number().optional().describe("A dashed line across"),
    min: z.number().optional().describe("The bottom of the scale; the lowest value or target when unset"),
    max: z.number().optional().describe("The top of the scale; the highest value or target when unset"),
    size: z.enum(["sm", "md"]).default("md").describe("sm is a line of text tall; md a medium control"),
  }),
  ghost: (p) => ({ kind: "box", width: { control: p.size, times: 3 }, height: { control: p.size }, radius: "md" }),
  a11y: { role: "img", accessibleName: "required", notes: ["Named by its label; its description reads the first, last, lowest and highest values."] },
  examples: [
    { name: "Coverage trend", props: { label: "Coverage this month", values: [100, 98, 92, 96, 100, 100, 88, 95, 100, 97], target: 95 } },
    { name: "Small", props: { label: "Overtime hours", size: "sm", values: [4, 6, 5, 9, 7, 12] } },
  ],
})
