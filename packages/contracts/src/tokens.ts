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
  "settings", "menu", "more-horizontal", "more-vertical", "grid",
  "trash", "pencil", "copy", "link", "share", "download", "upload",
  "info", "help", "alert-triangle", "alert-circle", "check-circle", "x-circle",
  "user", "users", "lock", "unlock", "eye", "eye-off", "sign-out",
  "home", "folder", "file", "image", "camera",
  "mail", "phone", "bell", "calendar", "clock", "map-pin", "globe",
  "star", "heart",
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
