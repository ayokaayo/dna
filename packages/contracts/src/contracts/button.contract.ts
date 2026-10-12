import { z } from "zod"
import { defineContract } from "../define.ts"
import { ControlSize, IconProps } from "../tokens.ts"

export const ButtonContract = defineContract({
  id: "dna.button",
  name: "Button",
  layer: "component",
  status: "stable",
  since: "0.1.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Triggers an action in place.",
    useWhen: ["submitting a form", "confirming or cancelling", "opening a dialog", "icon-only toolbar actions"],
    avoidWhen: [{ case: "navigating to another page or URL", use: "dna.link" }],
  },
  props: z.object({
    label: z.string().min(1).max(40).describe("Visible label, and the accessible name when hideLabel is set"),
    variant: z
      .enum(["primary", "secondary", "tertiary", "danger"])
      .default("secondary")
      .describe("primary: solid, the one main action. secondary: outlined. tertiary: no box, lowest emphasis. danger: destructive"),
    size: ControlSize.default("md"),
    ...IconProps,
    hideLabel: z.boolean().default(false).describe("Icon-only button showing iconStart; label becomes the accessible name"),
    isDisabled: z.boolean().default(false),
    isPending: z
      .boolean()
      .default(false)
      .describe("The action is running: a spinner takes the start icon's place (or appears before the label), the button keeps its colours and focus, and presses are ignored"),
    type: z.enum(["button", "submit", "reset"]).default("button"),
  })
    .refine((p) => !p.hideLabel || p.iconStart !== undefined, {
      message: "hideLabel requires iconStart, otherwise the button has no visible content",
      path: ["hideLabel"],
    }),
  placement: [
    {
      kind: "enclosed",
      when: { hideLabel: true, variant: "tertiary" },
      description:
        "A boxless icon-only button must sit inside a component that draws a box, such as a Surface or Dialog. Standing alone it floats; use secondary, primary or danger instead.",
    },
  ],
  events: { press: { description: "The user activated the button" } },
  ghost: (p) => ({
    kind: "box",
    width: p.hideLabel ? { control: p.size } : { chars: p.label.length + (p.iconStart || p.isPending ? 2 : 0) + (p.iconEnd ? 2 : 0), style: "label.md", pad: p.size === "sm" ? "sm" : p.size === "md" ? "md" : "lg" },
    height: { control: p.size },
    radius: "md",
  }),
  a11y: { role: "button", accessibleName: "required", keyboard: { Enter: "activate", Space: "activate" } },
  examples: [
    { name: "Primary", props: { label: "Save", variant: "primary" } },
    { name: "Secondary", props: { label: "Cancel" } },
    { name: "Tertiary", props: { label: "Learn more", variant: "tertiary" } },
    { name: "Danger with icon", props: { label: "Delete", variant: "danger", iconStart: "trash" } },
    { name: "Trailing icon", props: { label: "Open", iconEnd: "external-link" } },
    { name: "Icon only", props: { label: "Settings", iconStart: "settings", hideLabel: true } },
    { name: "Disabled", props: { label: "Submit", isDisabled: true } },
    { name: "Pending", props: { label: "Saving", variant: "primary", isPending: true } },
  ],
})
