import { parseProps, ThinkingIndicatorContract, type InputPropsOf } from "@dna/contracts"
import { Animated, Text, View } from "react-native"
import { useThinkingDots } from "../lib/motion.ts"
import { useTheme } from "../theme.tsx"

export type ThinkingIndicatorProps = InputPropsOf<typeof ThinkingIndicatorContract>

/** Three dots that brighten in turn, then what the agent is doing in words; a polite live region, as on @dna/web. */
export function ThinkingIndicator(props: ThinkingIndicatorProps) {
  const p = parseProps(ThinkingIndicatorContract, props)
  const { tokens, color } = useTheme()
  const dots = useThinkingDots()
  const t = tokens.text["label.md"]
  const dot = tokens.space["2xs"]
  return (
    <View
      testID="dna:ThinkingIndicator"
      role="status"
      accessible
      accessibilityLabel={p.label}
      accessibilityLiveRegion="polite"
      style={{ flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: tokens.space.xs }}
    >
      <View style={{ flexDirection: "row", gap: tokens.space["3xs"] }}>
        {dots.map((style, i) => (
          <Animated.View key={i} style={[{ width: dot, height: dot, borderRadius: dot, backgroundColor: color.fg.muted }, style]} />
        ))}
      </View>
      <Text style={{ ...t, fontWeight: t.fontWeight as "500", color: color.fg.muted }}>{p.label}</Text>
    </View>
  )
}
