import { z } from "zod"
import { defineContract } from "../define.ts"
import type { IconNameValue } from "../tokens.ts"

export const BANNER_TONES = ["neutral", "info", "success", "warning", "danger"] as const
export type BannerTone = (typeof BANNER_TONES)[number]
/** The same icons as toasts and field messages, so a tone always looks the same. Neutral has none. */
export const BANNER_ICONS: Record<Exclude<BannerTone, "neutral">, IconNameValue> = {
  info: "info",
  success: "check-circle",
  warning: "alert-triangle",
  danger: "x-circle",
}
/** What a screen reader hears before the title, since the icon is decorative. */
export const BANNER_SPOKEN: Record<BannerTone, string> = { neutral: "", info: "Info: ", success: "Success: ", warning: "Warning: ", danger: "Error: " }

export const BannerContract = defineContract({
  id: "dna.banner",
  name: "Banner",
  layer: "compound",
  status: "experimental",
  since: "0.8.0",
  platforms: ["web", "native"],
  intent: {
    purpose:
      "A message about a page or section that stays until its cause goes: a failed sync, a trial ending, a release waiting on you. A tinted band with the tone's icon, a title, a line of detail and up to two actions.",
    useWhen: ["something about the page needs attention and should stay visible", "an agent is waiting on the person, shown where they are working"],
    avoidWhen: [
      { case: "confirming something that just happened", use: "dna.toast" },
      { case: "an error in one form field", use: "the field's message prop" },
      { case: "a decision that must be made before anything else", use: "dna.dialog" },
    ],
  },
  props: z.object({
    title: z.string().min(1).max(80),
    description: z.string().min(1).max(240).optional(),
    tone: z.enum(BANNER_TONES).default("info").describe("Sets the fill and the icon. danger for failures, warning for what will go wrong, info for what needs you"),
    isDismissable: z.boolean().default(false).describe("Shows a close button; the app hides the banner on dismiss"),
  }),
  events: { dismiss: { description: "The user closed the banner" } },
  slots: {
    actions: { description: "What to do about it, primary last: buttons or a link", accepts: ["dna.button", "dna.link"], max: 2 },
  },
  composition: [
    { kind: "maxMatching", description: "A banner has at most one primary action", slot: "actions", match: { type: "dna.button", prop: "variant", equals: "primary" }, max: 1 },
  ],
  encloses: true,
  ghost: () => ({ kind: "box", width: "fill", height: { lines: 2, style: "body.md", pad: "sm" }, radius: "md" }),
  a11y: {
    role: "status",
    accessibleName: "none",
    notes: [
      "A banner is a polite status, so one that appears while the page is open is read once; a danger banner is an alert, read at once.",
      "The tone is spoken before the title (Warning: …), since the icon is decorative. The banner never takes focus.",
    ],
  },
  examples: [
    {
      name: "Waiting on you",
      props: { title: "2.5.0 needs your review", description: "Three changes to the version, the changelog and the status page." },
      slots: { actions: [{ type: "Button", props: { label: "Review changes", variant: "primary" } }] },
    },
    {
      name: "Warning",
      props: { title: "Your trial ends in 3 days", description: "Add a card to keep your projects and invoices.", tone: "warning", isDismissable: true },
      slots: { actions: [{ type: "Button", props: { label: "Add a card" } }] },
    },
    { name: "Failed", props: { title: "Sync failed", description: "Changes since 10:42 are only on this device.", tone: "danger" }, slots: { actions: [{ type: "Button", props: { label: "Retry" } }] } },
    { name: "Done", props: { title: "Meridian 2.5.0 is live", tone: "success", isDismissable: true } },
  ],
})
