import { z } from "zod"
import { defineContract } from "../define.ts"
import { FgColor, TextStyle } from "../tokens.ts"

export const TextContract = defineContract({
  id: "dna.text",
  name: "Text",
  layer: "primitive",
  status: "stable",
  since: "0.1.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Renders text in one of the token text styles and colours.",
    useWhen: ["any visible text that is not part of another component", "headings", "captions"],
    avoidWhen: [{ case: "text inside buttons or fields", use: "the component's label prop" }],
  },
  props: z.object({
    style: TextStyle.default("body.md"),
    color: FgColor.default("default"),
    level: z
      .number()
      .int()
      .min(1)
      .max(4)
      .optional()
      .describe("Heading level for the document outline; only valid with heading or display styles"),
    align: z.enum(["start", "center", "end"]).default("start"),
    truncate: z
      .enum(["none", "end", "middle"])
      .default("none")
      .describe("Keep to one line. end cuts the tail (Settings…); middle keeps both ends (prot…ilestone-1), for names and paths"),
  }).refine((p) => p.level === undefined || p.style.startsWith("heading") || p.style.startsWith("display"), {
    message: "level is only valid with heading or display styles",
    path: ["level"],
  }),
  slots: { default: { description: "The text", accepts: "text", required: true } },
  ghost: (p, c) => ({ kind: "text", style: p.style, chars: c.text?.length ?? 24, ...(p.truncate !== "none" && { wrap: false }) }),
  a11y: { accessibleName: "none", notes: ["Headings must set level so screen readers get a document outline."] },
  examples: [
    { name: "Body", props: {}, slots: { default: "The quick brown fox." } },
    { name: "Page heading", props: { style: "heading.lg", level: 1 }, slots: { default: "Settings" } },
    { name: "Muted caption", props: { style: "body.sm", color: "muted" }, slots: { default: "Saved 2 min ago" } },
    {
      name: "Middle truncation",
      description: "Long names and paths keep their start and end, where they differ.",
      props: { style: "code.md", truncate: "middle" },
      slots: { default: "prototype/milestone-1-with-a-very-long-branch-name-for-testing" },
    },
  ],
})
