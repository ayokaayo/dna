import { z } from "zod"
import { defineContract } from "../define.ts"

export const TooltipContract = defineContract({
  id: "dna.tooltip",
  name: "Tooltip",
  layer: "component",
  status: "experimental",
  since: "0.3.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A short hint about a button, shown on hover and focus on web and on long press on mobile.",
    useWhen: ["naming an icon-only button's action for sighted users", "showing a shortcut for a button"],
    avoidWhen: [
      { case: "anything the user must read to continue", use: "dna.text" },
      { case: "links or controls inside the hint", use: "dna.dialog" },
    ],
  },
  props: z.object({
    text: z.string().min(1).max(80).describe("The hint. Plain text, one short line"),
    placement: z.enum(["top", "bottom", "start", "end"]).default("top"),
  }),
  slots: {
    default: { description: "Exactly one Button: the control the hint is about", accepts: ["dna.button"], required: true, min: 1, max: 1 },
  },
  ghost: () => ({ kind: "slot", take: 1 }),
  a11y: {
    role: "tooltip",
    accessibleName: "none",
    notes: [
      "The hint describes the button (aria-describedby); it never replaces the button's own label.",
      "On mobile the hint is the button's accessibility hint, and a long press shows it.",
    ],
  },
  examples: [
    {
      name: "Icon button",
      props: { text: "Copy link" },
      slots: { default: [{ type: "Button", props: { label: "Copy", iconStart: "copy", hideLabel: true } }] },
    },
    {
      name: "Shortcut",
      props: { text: "Search (⌘K)", placement: "bottom" },
      slots: { default: [{ type: "Button", props: { label: "Search", iconStart: "search" } }] },
    },
  ],
})
