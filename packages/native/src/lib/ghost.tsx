/**
 * Draws a contract's ghost (its loading shape) with tokens, as @dna/web does.
 * Text ghosts are invisible text on a fill, so they wrap where real text would.
 */
import type { Ghost, GhostLength } from "@dna/contracts"
import type { ReactNode } from "react"
import { Animated, Text, View, type DimensionValue } from "react-native"
import { useGhostPulse } from "./motion.ts"
import { useTheme, type DnaTheme } from "../theme.tsx"

/** Words of varying length adding up to about `chars` characters. Same as @dna/web. */
export function ghostWords(chars: number): string {
  const lengths = [5, 3, 7, 4, 6, 2, 8, 4]
  const words: string[] = []
  let used = 0
  for (let i = 0; used < chars; i++) {
    const n = Math.min(lengths[i % lengths.length]!, Math.max(1, chars - used))
    words.push("x".repeat(n))
    used += n + 1
  }
  return words.join(" ")
}

/** Average glyph width as a share of font size; close to the ch unit the web uses. */
const CH = 0.6

function length(l: GhostLength, t: DnaTheme["tokens"]): DimensionValue {
  if (l === "fill") return "100%"
  const pad = (p?: string) => (p ? t.space[p as keyof typeof t.space] : 0)
  if ("chars" in l) return l.chars * t.text[l.style].fontSize * CH + 2 * pad(l.pad)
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
      return (
        <Animated.View style={pulse} testID="dna:ghost:text">
          <Text style={{ ...s, fontWeight: s.fontWeight as "400", color: "transparent" }} {...(ghost.wrap === false && { numberOfLines: 1 })}>
            <Text style={{ backgroundColor: fill }}>{ghostWords(ghost.chars)}</Text>
          </Text>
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
            ...(ghost.indent && { paddingStart: length(ghost.indent, tokens) as number }),
          }}
        >
          {ghost.children.map((g, i) => (
            <GhostView key={i} ghost={g} {...(frame && { frame })} />
          ))}
        </View>
      )
  }
}
