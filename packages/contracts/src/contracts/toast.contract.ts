import { z } from "zod"
import { defineContract } from "../define.ts"
import type { IconNameValue } from "../tokens.ts"

export const TOAST_TONES = ["neutral", "success", "danger", "info"] as const
export type ToastTone = (typeof TOAST_TONES)[number]
/** The same icons as field messages, so a tone always looks the same. Neutral has none. */
export const TOAST_ICONS: Record<Exclude<ToastTone, "neutral">, IconNameValue> = {
  success: "check-circle",
  danger: "x-circle",
  info: "info",
}
/** What a screen reader hears before the title, since the icon is decorative. */
export const TOAST_SPOKEN: Record<ToastTone, string> = { neutral: "", success: "Success: ", danger: "Error: ", info: "Info: " }

export const ToastContract = defineContract({
  id: "dna.toast",
  name: "Toast",
  layer: "component",
  status: "experimental",
  since: "0.3.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A brief notice about something that just happened, in a stack at the screen's edge. Apps show one with showToast; a spec can place one to show the state.",
    useWhen: ["confirming an action finished, such as Saved or Link copied", "a failure in the background with a way to retry"],
    avoidWhen: [
      { case: "an error in a form field", use: "the field's message prop" },
      { case: "a decision the user must make", use: "dna.dialog" },
    ],
  },
  props: z.object({
    title: z.string().min(1).max(60),
    description: z.string().min(1).max(140).optional(),
    tone: z.enum(TOAST_TONES).default("neutral").describe("success, danger and info add their icon and colour; neutral has neither"),
    actionLabel: z.string().min(1).max(20).optional().describe("A single action, such as Undo or Retry"),
    isDismissable: z.boolean().default(true).describe("Shows a close button"),
  }),
  events: {
    action: { description: "The user pressed the action" },
    dismiss: { description: "The user closed the toast" },
  },
  encloses: true,
  ghost: (p) => ({
    kind: "box",
    width: "fill",
    height: { lines: p.description ? 2 : 1, style: "label.md", pad: "md" },
    radius: "md",
  }),
  a11y: {
    role: "status",
    accessibleName: "none",
    notes: [
      "Toasts are announced politely when they appear; danger toasts are announced at once.",
      "Toasts never take focus. A toast with an action stays until it is dismissed, so the action stays reachable.",
    ],
  },
  examples: [
    { name: "Saved", props: { title: "Changes saved", tone: "success" } },
    {
      name: "Undo",
      props: { title: "Moved to trash", description: "3 files", actionLabel: "Undo" },
    },
    {
      name: "Failed",
      props: { title: "Couldn't upload", description: "The connection dropped before the file finished.", tone: "danger", actionLabel: "Retry" },
    },
  ],
})
