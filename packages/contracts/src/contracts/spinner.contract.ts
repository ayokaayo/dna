import { z } from "zod"
import { defineContract } from "../define.ts"
import { FgColor, IconSize } from "../tokens.ts"

export const SpinnerContract = defineContract({
  id: "dna.spinner",
  name: "Spinner",
  layer: "primitive",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Shows that something is loading when its progress cannot be measured. It turns once every motion.spin.period and pulses instead when the system asks for reduced motion.",
    useWhen: ["waiting on a short request", "a region that is loading its content"],
    avoidWhen: [
      { case: "a button whose action is running", use: "dna.button with isPending" },
    ],
  },
  props: z.object({
    size: IconSize.default("md").describe("Matches the icon sizes, so a spinner can stand in for an icon"),
    color: FgColor.default("muted").describe("Colour of the turning arc; the track is a faint ring of the same colour"),
    label: z.string().min(1).max(40).default("Loading").describe("What is loading, for screen readers, e.g. 'Loading files'"),
  }),
  ghost: (p) => ({ kind: "box", width: { icon: p.size }, height: { icon: p.size }, radius: "full" }),
  a11y: {
    role: "progressbar",
    accessibleName: "required",
    notes: ["Indeterminate: it exposes no value, only its label."],
  },
  examples: [
    { name: "Default", props: {} },
    { name: "Small", props: { size: "sm", label: "Loading files" } },
    { name: "Large", props: { size: "lg", color: "default", label: "Loading project" } },
  ],
})
