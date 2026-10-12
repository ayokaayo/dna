import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconName, IconProps } from "../tokens.ts"

export const TextFieldContract = defineContract({
  id: "dna.text-field",
  name: "TextField",
  layer: "component",
  status: "stable",
  since: "0.1.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A labelled single-line text input with help and error text.",
    useWhen: ["names, emails, passwords, search terms", "any short free-text value"],
    avoidWhen: [
      { case: "multi-line text", use: "a text area (not yet in DNA)" },
      { case: "choosing from known options", use: "a select (not yet in DNA)" },
    ],
  },
  props: z.object({
    label: z.string().min(1).max(60).describe("Always required; it is the field's accessible name"),
    name: z.string().optional(),
    type: z.enum(["text", "email", "password", "search", "url", "tel"]).default("text"),
    placeholder: z.string().optional(),
    description: z.string().optional().describe("Help text under the field"),
    errorMessage: z.string().optional().describe("Shown and announced when set; marks the field invalid"),
    defaultValue: z.string().optional(),
    isRequired: z.boolean().default(false),
    isDisabled: z.boolean().default(false),
    isReadOnly: z.boolean().default(false),
    ...IconProps,
    endAction: z
      .object({ icon: IconName, label: z.string().min(1).max(40).describe("Accessible name of the action") })
      .strict()
      .optional()
      .describe("A button inside the field on the right, such as clear, show password or more options"),
  }).refine((p) => !(p.iconEnd && p.endAction), {
    message: "Use iconEnd or endAction, not both; they share the right side of the field",
    path: ["endAction"],
  }),
  events: {
    change: { description: "The value changed", payload: "string" },
    endAction: { description: "The user pressed the endAction button" },
  },
  a11y: {
    role: "textbox",
    accessibleName: "required",
    notes: ["Label, description and error are linked to the input for screen readers."],
  },
  examples: [
    { name: "Email", props: { label: "Email", type: "email", placeholder: "you@example.com", isRequired: true } },
    { name: "With help", props: { label: "Display name", description: "Shown on your profile" } },
    { name: "Invalid", props: { label: "Password", type: "password", errorMessage: "At least 12 characters" } },
    { name: "Search with icon", props: { label: "Search", type: "search", iconStart: "search", placeholder: "Files, people, apps" } },
    { name: "With end action", props: { label: "Password", type: "password", endAction: { icon: "eye", label: "Show password" } } },
  ],
})
