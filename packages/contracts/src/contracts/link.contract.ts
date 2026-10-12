import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconProps, TextStyle } from "../tokens.ts"

export const LinkContract = defineContract({
  id: "dna.link",
  name: "Link",
  layer: "primitive",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Text that goes somewhere: another screen, a document or an outside site. Always underlined, so it reads as a link without colour.",
    useWhen: ["navigating to another page or screen", "opening a document or an outside site"],
    avoidWhen: [
      { case: "doing something on this screen, such as saving or opening a dialog", use: "dna.button" },
      { case: "a link that should look like a button", use: "dna.button" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(80).describe("The link text. Say where it goes ('Billing settings'), never 'click here'"),
      href: z.string().min(1).describe("Where it goes: a path such as /settings/billing, or a full URL"),
      style: TextStyle.default("body.md").describe("Text style; match the text around it"),
      external: z
        .boolean()
        .default(false)
        .describe("Opens outside the app (a new tab on web, the browser on native) and shows the external-link icon"),
      ...IconProps,
    })
    .refine((p) => !(p.external && p.iconEnd), {
      message: "external links show the external-link icon at the end, so iconEnd is not allowed with external",
      path: ["iconEnd"],
    }),
  events: {
    press: {
      description:
        "The user followed the link. Use it for in-app routing. Without it the web follows the href; native opens full URLs only, so paths need a handler there.",
    },
  },
  ghost: (p) => ({ kind: "text", style: p.style, chars: p.label.length + (p.iconStart || p.iconEnd || p.external ? 2 : 0) }),
  a11y: {
    role: "link",
    accessibleName: "required",
    keyboard: { Enter: "follow" },
    notes: ["External links tell screen readers they open in a new tab or the browser."],
  },
  examples: [
    { name: "Default", props: { label: "Billing settings", href: "/settings/billing" } },
    { name: "External", props: { label: "Phosphor icons", href: "https://phosphoricons.com", external: true } },
    { name: "With icon", props: { label: "Back to files", href: "/files", iconStart: "arrow-left", style: "label.md" } },
  ],
})
