import { z } from "zod"
import { defineContract } from "../define.ts"

export const MetricContract = defineContract({
  id: "dna.metric",
  name: "Metric",
  layer: "molecule",
  status: "experimental",
  since: "0.5.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "One number that matters, with its name and how it moved: a label, a large value and an optional change with its direction.",
    useWhen: ["a row of key figures at the top of a dashboard", "a total or rate beside the content it sums up"],
    avoidWhen: [
      { case: "a count beside a label or tab", use: "dna.counter" },
      { case: "many numbers to compare", use: "dna.table" },
    ],
  },
  props: z.object({
    label: z.string().min(1).max(40).describe("What is measured: Revenue, Active users"),
    value: z.string().min(1).max(16).describe("Formatted by the app, unit included: €48,200, 3.2%, 1,284"),
    change: z
      .object({
        label: z.string().min(1).max(24).describe("The change, formatted: +12%, −3 since last week"),
        direction: z.enum(["up", "down", "flat"]),
        sentiment: z.enum(["positive", "negative", "neutral"]).default("neutral").describe("Whether the change is good news; up is not always good, as with costs"),
      })
      .strict()
      .optional(),
    boxed: z.boolean().default(true).describe("Draws the metric in a box; false lays it flush, as inside a card"),
  }),
  // The box stays; inside, a label bar, the value at display size and the change's line.
  ghost: (p) => ({
    kind: "column",
    gap: "2xs",
    panel: p.boxed,
    children: [
      { kind: "text", style: "label.md", width: "short" },
      { kind: "text", style: "display.md", width: "word" },
      ...(p.change ? [{ kind: "text", style: "label.sm", width: "word" } as const] : []),
    ],
  }),
  a11y: {
    accessibleName: "none",
    notes: ["Read as label, value, then the change with its direction in words (up, down or no change), so the arrow and colour never carry it alone."],
  },
  examples: [
    { name: "Rising", props: { label: "Revenue", value: "€48,200", change: { label: "+12% vs last month", direction: "up", sentiment: "positive" } } },
    { name: "Costs falling", description: "Down is good news here, so it reads green.", props: { label: "Cloud costs", value: "€3,120", change: { label: "−8%", direction: "down", sentiment: "positive" } } },
    { name: "Value only", props: { label: "Open tasks", value: "37" } },
  ],
})
