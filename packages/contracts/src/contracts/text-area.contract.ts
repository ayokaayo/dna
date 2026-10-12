import { z } from "zod"
import { defineContract } from "../define.ts"

export const TextAreaContract = defineContract({
  id: "dna.text-area",
  name: "TextArea",
  layer: "component",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A labelled multi-line text input with help and error text. Same box and states as TextField.",
    useWhen: ["descriptions, comments and messages", "any free text that may run past one line"],
    avoidWhen: [{ case: "a short single-line value", use: "dna.text-field" }],
  },
  props: z.object({
    label: z.string().min(1).max(60).describe("Always required; it is the field's accessible name"),
    name: z.string().optional(),
    placeholder: z.string().optional(),
    description: z.string().optional().describe("Help text under the field"),
    errorMessage: z.string().optional().describe("Shown and announced when set; marks the field invalid"),
    defaultValue: z.string().optional(),
    rows: z.number().int().min(2).max(12).default(3).describe("Visible lines before it scrolls"),
    maxLength: z.number().int().min(1).optional().describe("Most characters allowed; a counter shows under the field"),
    isRequired: z.boolean().default(false),
    isDisabled: z.boolean().default(false),
    isReadOnly: z.boolean().default(false),
  }),
  events: { change: { description: "The value changed", payload: "string" } },
  a11y: {
    role: "textbox",
    accessibleName: "required",
    notes: ["Label, description and error are linked to the input. The limit is enforced by the input; the counter is visual only, so it does not interrupt typing."],
  },
  examples: [
    { name: "Comment", props: { label: "Comment", placeholder: "Leave a comment" } },
    { name: "With limit", props: { label: "Bio", description: "Shown on your profile", maxLength: 160, rows: 4 } },
    { name: "Invalid", props: { label: "Reason", errorMessage: "Tell us why you are leaving", isRequired: true } },
    { name: "Disabled", props: { label: "Notes", defaultValue: "Archived with the project.", isDisabled: true } },
  ],
})
