/** Zod enums over the generated token names, so props can only accept tokens. */
import {
  bgColorTokens,
  borderColorTokens,
  controlSizeTokens,
  fgColorTokens,
  iconSizeTokens,
  radiusTokens,
  shadowTokens,
  spaceTokens,
  textStyleTokens,
} from "@dna/tokens"
import { z } from "zod"

export const Space = z.enum(spaceTokens).describe("Spacing token name")
export const Radius = z.enum(radiusTokens).describe("Radius token name")
export const ControlSize = z.enum(controlSizeTokens).describe("Control size token name")
export const IconSize = z.enum(iconSizeTokens).describe("Icon size token name")
export const TextStyle = z.enum(textStyleTokens).describe("Text style token name")
export const Shadow = z.enum(shadowTokens).describe("Shadow token name")
export const BgColor = z.enum(bgColorTokens).describe("Background colour token name")
export const FgColor = z.enum(fgColorTokens).describe("Foreground colour token name")
export const BorderColor = z.enum(borderColorTokens).describe("Border colour token name")

/** Curated icon set. Renderers map each name to a platform icon; nothing outside this list renders. */
export const ICON_NAMES = [
  "plus", "minus", "x", "check",
  "chevron-up", "chevron-down", "chevron-left", "chevron-right",
  "arrow-up", "arrow-down", "arrow-left", "arrow-right", "external-link",
  "search", "filter", "sort", "sliders", "refresh",
  "settings", "menu", "sidebar", "more-horizontal", "more-vertical", "grid",
  "trash", "pencil", "copy", "link", "share", "download", "upload",
  "info", "help", "alert-triangle", "alert-circle", "check-circle", "x-circle",
  "user", "users", "lock", "unlock", "eye", "eye-off", "sign-out",
  "home", "folder", "file", "image", "camera", "database",
  "mail", "phone", "mobile", "monitor", "bell", "calendar", "clock", "map-pin", "globe",
  "star", "sparkle", "dna", "heart", "sun", "moon",
  // Working with agents.
  "send", "stop", "paperclip", "mic", "thumbs-up", "thumbs-down", "bot", "brain", "wrench", "terminal",
  "code", "play", "pause", "quote", "book", "list-checks", "hand", "shield", "lightbulb", "chat",
  // Staff and rosters.
  "graduation-cap", "briefcase", "hourglass", "baby",
] as const
export const IconName = z.enum(ICON_NAMES).describe("Icon name from the DNA icon set")
export type IconNameValue = (typeof ICON_NAMES)[number]

/**
 * The one way a component takes icons. Every contract whose component shows a
 * label spreads these in, so agents learn the pattern once: iconStart sits
 * before the label, iconEnd after it, and both are decorative.
 */
export const IconProps = {
  iconStart: IconName.optional().describe("Decorative icon before the label"),
  iconEnd: IconName.optional().describe("Decorative icon after the label"),
}

/**
 * Semantic tones. Each maps to a text role (fg.<tone>) and a faint fill
 * (bg.<tone>-subtle, or bg.neutral for neutral) whose contrast is checked together.
 */
export const TONES = ["neutral", "accent", "danger", "success", "warning", "info"] as const
export const Tone = z.enum(TONES).describe("Semantic tone: neutral, accent, danger, success, warning or info")
export type ToneValue = (typeof TONES)[number]

/**
 * The one message a form control shows under itself. error marks the control
 * invalid (red edge, announced at once); success and info only add the line.
 * Each tone has its own icon before the text, so colour never carries it alone.
 */
export const FIELD_MESSAGE_TONES = ["error", "success", "info"] as const
export type FieldMessageTone = (typeof FIELD_MESSAGE_TONES)[number]
export const FIELD_MESSAGE_ICONS: Record<FieldMessageTone, IconNameValue> = {
  error: "x-circle",
  success: "check-circle",
  info: "info",
}
export const FieldMessage = z
  .object({
    tone: z.enum(FIELD_MESSAGE_TONES).describe("error: red, marks the control invalid. success: green. info: blue"),
    text: z.string().min(1).max(160),
  })
  .strict()
  .describe("A message under the control, with its tone's icon before the text. Replaces the description while shown")
