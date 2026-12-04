import type { ToneValue } from "@dna/contracts"
import type { DnaTheme } from "../theme.tsx"

type Colors = DnaTheme["color"]

/** Same pairing as the web: a faint fill and the tone's text colour, contrast-checked together in the tokens. */
export const toneFill = (c: Colors, tone: ToneValue): string =>
  tone === "neutral" ? c.bg.neutral : c.bg[`${tone}-subtle`]

export const toneText = (c: Colors, tone: ToneValue): string => (tone === "neutral" ? c.fg.default : c.fg[tone])

/** Solid mark for dots; each meets 3:1 on surfaces. */
export const toneMark = (c: Colors, tone: ToneValue): string => (tone === "neutral" ? c.fg.subtle : c.fg[tone])

/** The darker 1px ring around each mark, so a dot always shows two colours. */
export const toneRing = (c: Colors, tone: ToneValue): string => c.border[`mark-${tone}`]
