import { z } from "zod"
import { defineContract } from "../define.ts"

export const DialogContract = defineContract({
  id: "dna.dialog",
  name: "Dialog",
  layer: "component",
  status: "stable",
  since: "0.1.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A modal that interrupts the user for a focused task or decision. Always shown on the overlay preset: the page behind is blurred (blur.overlay) and lightly dimmed (color.overlay.scrim).",
    useWhen: ["confirming a destructive action", "short forms that must finish before continuing"],
    avoidWhen: [
      { case: "non-blocking messages", use: "a toast (not yet in DNA)" },
      { case: "long or multi-step flows", use: "a full page or window" },
    ],
  },
  props: z.object({
    title: z.string().min(1).max(80).describe("Heading and accessible name of the dialog"),
    description: z.string().optional(),
    size: z.enum(["sm", "md", "lg"]).default("md"),
    isDismissable: z.boolean().default(true).describe("Close on Escape and outside click"),
  }),
  slots: {
    default: { description: "Dialog body", accepts: "any" },
    actions: { description: "Buttons at the bottom, primary last", accepts: ["dna.button"], max: 3 },
  },
  composition: [
    {
      kind: "maxMatching",
      description: "A dialog has at most one primary action",
      slot: "actions",
      match: { type: "dna.button", prop: "variant", equals: "primary" },
      max: 1,
    },
  ],
  events: { close: { description: "The dialog was dismissed or an action closed it" } },
  encloses: true,
  ghost: () => ({ kind: "none" }),
  a11y: {
    role: "dialog",
    accessibleName: "required",
    keyboard: { Escape: "close when dismissable", Tab: "focus stays inside the dialog" },
    notes: ["Focus moves into the dialog on open and returns to the trigger on close."],
  },
  examples: [
    {
      name: "Confirm delete",
      props: { title: "Delete file?", description: "This cannot be undone.", size: "sm" },
      slots: {
        actions: [
          { type: "Button", props: { label: "Cancel" } },
          { type: "Button", props: { label: "Delete", variant: "danger" } },
        ],
      },
    },
  ],
})
