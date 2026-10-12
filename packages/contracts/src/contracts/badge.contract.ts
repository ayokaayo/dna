import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconName, Tone } from "../tokens.ts"

export const BadgeContract = defineContract({
  id: "dna.badge",
  name: "Badge",
  layer: "primitive",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A small read-only label for a count, state or category, on a faint tinted fill.",
    useWhen: ["counts and diff stats", "a state such as Draft or Failed", "a category tag"],
    avoidWhen: [
      { case: "something the user can press", use: "dna.button" },
      { case: "a state shown by colour alone, without words", use: "dna.status-dot" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(32).optional().describe("The badge text, in the badge's tone"),
      tone: Tone.default("neutral"),
      parts: z
        .array(z.object({ text: z.string().min(1).max(16), tone: Tone }).strict())
        .min(2)
        .max(4)
        .optional()
        .describe("Several differently toned pieces in one badge, such as a diff stat: +18,991 in success, −0 in danger"),
      iconStart: IconName.optional().describe("Decorative icon before the text"),
    })
    .refine((p) => (p.label === undefined) !== (p.parts === undefined), {
      message: "Give either label or parts, not both and not neither",
      path: ["label"],
    }),
  ghost: (p) => ({ kind: "box", width: { chars: (p.label ?? p.parts?.map((x) => x.text).join(" ") ?? "").length + (p.iconStart ? 2 : 0), style: "label.sm", pad: "xs" }, height: { lines: 1, style: "label.sm", pad: "3xs" }, radius: "sm" }),
  a11y: {
    accessibleName: "none",
    notes: ["The text is read as is. Colour never carries meaning alone: the words do."],
  },
  examples: [
    { name: "Neutral", props: { label: "Draft" } },
    { name: "Tones", props: { label: "Failed", tone: "danger", iconStart: "x-circle" } },
    { name: "Success", props: { label: "Merged", tone: "success" } },
    {
      name: "Diff stat",
      props: { parts: [{ text: "+18,991", tone: "success" }, { text: "−0", tone: "danger" }] },
    },
  ],
})
