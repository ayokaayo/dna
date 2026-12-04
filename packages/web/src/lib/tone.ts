import type { ToneValue } from "@dna/contracts"

/** Faint fill per tone; each pairs with toneText below, and the pair is contrast-checked in the tokens. */
export const toneFill: Record<ToneValue, string> = {
  neutral: "bg-bg-neutral", accent: "bg-bg-accent-subtle", danger: "bg-bg-danger-subtle",
  success: "bg-bg-success-subtle", warning: "bg-bg-warning-subtle", info: "bg-bg-info-subtle",
}

export const toneText: Record<ToneValue, string> = {
  neutral: "text-fg-default", accent: "text-fg-accent", danger: "text-fg-danger",
  success: "text-fg-success", warning: "text-fg-warning", info: "text-fg-info",
}

/** Solid mark per tone, for dots and other small shapes; each meets 3:1 on surfaces. */
export const toneMark: Record<ToneValue, string> = {
  neutral: "bg-fg-subtle", accent: "bg-fg-accent", danger: "bg-fg-danger",
  success: "bg-fg-success", warning: "bg-fg-warning", info: "bg-fg-info",
}

/** The darker 1px ring around each mark, so a dot always shows two colours. */
export const toneRing: Record<ToneValue, string> = {
  neutral: "border-border-mark-neutral", accent: "border-border-mark-accent", danger: "border-border-mark-danger",
  success: "border-border-mark-success", warning: "border-border-mark-warning", info: "border-border-mark-info",
}
