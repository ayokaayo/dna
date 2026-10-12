import { z } from "zod"
import { defineContract } from "../define.ts"

export const DialogTriggerContract = defineContract({
  id: "dna.dialog-trigger",
  name: "DialogTrigger",
  layer: "component",
  status: "stable",
  since: "0.1.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Connects a button to the dialog it opens.",
    useWhen: ["every dialog opened by a button"],
    avoidWhen: [],
  },
  props: z.object({
    defaultOpen: z.boolean().default(false),
  }),
  slots: {
    default: { description: "Exactly a Button then a Dialog", accepts: ["dna.button", "dna.dialog"], required: true, min: 2, max: 2 },
  },
  composition: [
    { kind: "sequence", description: "The first child is the Button, the second the Dialog", slot: "default", types: ["dna.button", "dna.dialog"] },
  ],
  ghost: () => ({ kind: "slot", take: 1 }),
  a11y: { accessibleName: "none", notes: ["The button gets aria-expanded and focus returns to it on close."] },
  examples: [
    {
      name: "Open settings",
      props: {},
      slots: {
        default: [
          { type: "Button", props: { label: "Open settings" } },
          { type: "Dialog", props: { title: "Settings" } },
        ],
      },
    },
  ],
})
