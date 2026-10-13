/**
 * Draws a contract's ghost (its loading shape) with tokens, as @dna/web does:
 * a text ghost is a bar per line at a generic width.
 */
import { GHOST_WIDTHS, type Ghost, type GhostLength, type GhostWidth } from "@dna/contracts"
import type { ReactNode } from "react"
import { Animated, View, type DimensionValue } from "react-native"
import { useGhostPulse } from "./motion.ts"
import { useTheme, type DnaTheme } from "../theme.tsx"

/** Average glyph width as a share of font size; close to the ch unit the web uses. */
const CH = 0.6

function length(l: GhostLength, t: DnaTheme["tokens"]): DimensionValue {
  if (l === "fill") return "100%"
  const pad = (p?: string) => (p ? t.space[p as keyof typeof t.space] : 0)
  if ("width" in l) return GHOST_WIDTHS[l.width] * t.text[l.style].fontSize * CH + 2 * pad(l.pad)
  if ("lines" in l) return l.lines * t.text[l.style].lineHeight + 2 * pad(l.pad)
  if ("control" in l) return t.controlSize[l.control] * (l.times ?? 1) + pad(l.plus)
  if ("icon" in l) return t.iconSize[l.icon] * (l.times ?? 1) + pad(l.plus)
  return t.space[l.space]
}

export function GhostView({ ghost, frame }: { ghost: Ghost; frame?: (g: Extract<Ghost, { kind: "frame" | "slot" }>) => ReactNode }): ReactNode {
  const { tokens, color } = useTheme()
  const pulse = useGhostPulse()
  const fill = color.bg.neutral
  switch (ghost.kind) {
    case "none":
      return null
    case "frame":
    case "slot":
      return frame?.(ghost) ?? null
    case "text": {
      const s = tokens.text[ghost.style]
      const lines = ghost.lines ?? 1
      const width = (w: GhostWidth): DimensionValue => (w === "full" ? "100%" : GHOST_WIDTHS[w] * s.fontSize * CH)
      return (
        <Animated.View style={pulse} testID="dna:ghost:text">
          {Array.from({ length: lines }, (_, i) => (
            <View key={i} style={{ height: s.lineHeight, justifyContent: "center" }}>
              <View
                style={{ height: s.fontSize * 0.75, width: width(i < lines - 1 ? "full" : ghost.width), maxWidth: "100%", borderRadius: tokens.radius.sm, backgroundColor: fill }}
              />
            </View>
          ))}
        </Animated.View>
      )
    }
    case "box":
      return (
        <Animated.View
          testID="dna:ghost:box"
          style={[
            {
              width: length(ghost.width, tokens),
              height: length(ghost.height, tokens),
              maxWidth: "100%",
              borderRadius: tokens.radius[ghost.radius],
              backgroundColor: fill,
            },
            pulse,
          ]}
        />
      )
    case "row":
    case "column":
      return (
        <View
          style={{
            flexDirection: ghost.kind === "row" ? "row" : "column",
            ...(ghost.kind === "row" && { flexWrap: "wrap" }),
            alignItems: ghost.kind === "row" ? (ghost.align === "center" ? "center" : "flex-start") : "stretch",
            gap: tokens.space[ghost.gap],
            ...(ghost.panel && {
              padding: tokens.space.md,
              backgroundColor: color.bg.surface,
              borderWidth: tokens.borderWidth.default,
              borderColor: color.border.default,
              borderRadius: tokens.radius.md,
            }),
            ...(ghost.inset && { paddingHorizontal: tokens.space[ghost.inset.x], paddingVertical: tokens.space[ghost.inset.y] }),
            ...(ghost.minHeight && { minHeight: length(ghost.minHeight, tokens) }),
          }}
        >
          {ghost.children.map((g, i) => (
            <GhostView key={i} ghost={g} {...(frame && { frame })} />
          ))}
        </View>
      )
  }
}
