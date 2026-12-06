import { parseProps, ThinkingIndicatorContract, type InputPropsOf } from "@dna/contracts"
import { createContext, use, type ComponentType, type ReactNode } from "react"
import { Animated, Text, View } from "react-native"
import { useThinkingDots } from "../lib/motion.ts"
import { DnaLoadingMark } from "./BrandMark.tsx"
import { useTheme } from "../theme.tsx"
import { Hug } from "../lib/hug.tsx"

export type ThinkingIndicatorProps = InputPropsOf<typeof ThinkingIndicatorContract>

/** Three dots that brighten in turn. Drawn only: the indicator's label carries the meaning. */
export function ThinkingDots() {
  const { tokens, color } = useTheme()
  const dots = useThinkingDots()
  const dot = tokens.space["2xs"]
  return (
    <View importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row", gap: tokens.space["3xs"] }}>
      {dots.map((style, i) => (
        <Animated.View key={i} style={[{ width: dot, height: dot, borderRadius: dot, backgroundColor: color.fg.muted }, style]} />
      ))}
    </View>
  )
}

const ThinkingMarkContext = createContext<ComponentType>(DnaLoadingMark)

/** Swaps the moving mark every ThinkingIndicator inside draws, as on @dna/web. It should hold still under reduced motion. */
export function ThinkingMarkProvider({ mark, children }: { mark: ComponentType; children: ReactNode }) {
  return <ThinkingMarkContext value={mark}>{children}</ThinkingMarkContext>
}

/** A moving mark (DNA's loading loop unless a ThinkingMarkProvider swaps it), then what the agent is doing in words; a polite live region, as on @dna/web. */
export function ThinkingIndicator(props: ThinkingIndicatorProps) {
  const p = parseProps(ThinkingIndicatorContract, props)
  const { tokens, color } = useTheme()
  const Mark = use(ThinkingMarkContext)
  const t = tokens.text["label.md"]
  return (
    <Hug>
      <View
        testID="dna:ThinkingIndicator"
        role="status"
        accessible
        accessibilityLabel={p.label}
        accessibilityLiveRegion="polite"
        style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs }}
      >
        <Mark />
        <Text style={{ ...t, fontWeight: t.fontWeight as "500", color: color.fg.muted }}>{p.label}</Text>
      </View>
    </Hug>
  )
}
