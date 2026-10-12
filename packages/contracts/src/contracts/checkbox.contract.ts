import { z } from "zod"
import { footOf } from "../ghost.ts"
import { defineContract } from "../define.ts"
import { FieldMessage } from "../tokens.ts"

export const CheckboxContract = defineContract({
  id: "dna.checkbox",
  name: "Checkbox",
  layer: "component",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A labelled on/off choice that is applied when a form is submitted, or one item in a list of independent choices.",
    useWhen: ["agreeing to terms", "choosing any number of options from a short list", "selecting rows"],
    avoidWhen: [
      { case: "a setting that takes effect immediately", use: "dna.switch" },
      { case: "exactly one choice from several", use: "dna.radio-group" },
    ],
  },
  props: z.object({
    label: z.string().min(1).max(80).describe("Always required; clicking it toggles the box"),
    description: z.string().optional().describe("Help text under the label"),
    message: FieldMessage.optional(),
    name: z.string().optional(),
    value: z.string().optional().describe("Submitted with the form when checked"),
    defaultSelected: z.boolean().default(false),
    isIndeterminate: z.boolean().default(false).describe("Some but not all of a group are checked; shows a dash"),
    isRequired: z.boolean().default(false),
    isDisabled: z.boolean().default(false),
  }),
  events: { change: { description: "The box was checked or unchecked", payload: "boolean" } },
  ghost: (p) => ({
    kind: "column",
    gap: "2xs",
    children: [
      { kind: "row", gap: "xs", align: "center", children: [{ kind: "box", width: { icon: "lg" }, height: { icon: "lg" }, radius: "sm" }, { kind: "text", style: "label.md", chars: p.label.length }] },
      ...(footOf(p) ? [{ kind: "column", gap: "none", indent: { icon: "lg", plus: "xs" }, children: [{ kind: "text", style: "body.sm", chars: footOf(p)!.length }] } as const] : []),
    ],
  }),
  a11y: {
    role: "checkbox",
    accessibleName: "required",
    keyboard: { Space: "toggle" },
    notes: ["Indeterminate is announced as mixed. Description and error are linked to the box."],
  },
  examples: [
    { name: "Unchecked", props: { label: "Email me about new features" } },
    { name: "Checked", props: { label: "Remember this device", defaultSelected: true } },
    { name: "Indeterminate", props: { label: "Select all files", isIndeterminate: true } },
    { name: "With help", props: { label: "Make repository public", description: "Anyone on the internet can see it" } },
    { name: "Invalid", props: { label: "I accept the terms", isRequired: true, message: { tone: "error", text: "Accept the terms to continue" } } },
    { name: "Disabled", props: { label: "Archived", defaultSelected: true, isDisabled: true } },
  ],
})
