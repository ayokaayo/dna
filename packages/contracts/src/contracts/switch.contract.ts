import { z } from "zod"
import { defineContract } from "../define.ts"
import { choiceGhost } from "../ghost.ts"

export const SwitchContract = defineContract({
  id: "dna.switch",
  name: "Switch",
  layer: "component",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A labelled on/off setting that takes effect the moment it is flipped, with no save step. Always a pill, a deliberate round exception like Avatar and Radio.",
    useWhen: ["turning a feature or notification on or off", "settings pages that apply immediately"],
    avoidWhen: [
      { case: "a choice applied when a form is submitted", use: "dna.checkbox" },
      { case: "choosing between more than two states", use: "dna.radio-group" },
    ],
  },
  props: z.object({
    label: z.string().min(1).max(80).describe("Name the setting, not the action: 'Email notifications', not 'Turn on email'"),
    description: z.string().optional().describe("Help text under the label"),
    name: z.string().optional(),
    value: z.string().optional(),
    defaultSelected: z.boolean().default(false),
    isDisabled: z.boolean().default(false),
  }),
  events: { change: { description: "The setting was turned on or off", payload: "boolean" } },
  ghost: () => choiceGhost({ width: { icon: "lg", times: 2 }, height: { icon: "lg" }, radius: "full" }),
  a11y: {
    role: "switch",
    accessibleName: "required",
    keyboard: { Space: "toggle" },
    notes: ["Announced as on or off. Changes apply at once, so do not pair a switch with a Save button."],
  },
  examples: [
    { name: "Off", props: { label: "Email notifications" } },
    { name: "On", props: { label: "Two-factor authentication", defaultSelected: true } },
    { name: "With help", props: { label: "Auto-merge", description: "Merge when checks pass and reviews are in" } },
    { name: "Disabled", props: { label: "Single sign-on", description: "Available on the Enterprise plan", isDisabled: true } },
  ],
})
