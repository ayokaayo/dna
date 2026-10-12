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
  "plus",
  "minus",
  "x",
  "check",
  "chevron-down",
  "chevron-right",
  "chevron-left",
  "search",
  "settings",
  "trash",
  "pencil",
  "info",
  "alert-triangle",
  "user",
  "folder",
  "file",
  "home",
  "menu",
  "more-horizontal",
  "external-link",
] as const
export const IconName = z.enum(ICON_NAMES).describe("Icon name from the DNA icon set")
export type IconNameValue = (typeof ICON_NAMES)[number]
