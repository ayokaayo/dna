import { parseProps, TooltipContract, type InputPropsOf } from "@dna/contracts"
import { useEffect, useState, type ReactNode } from "react"
import { Animated, Text, View, type ViewStyle } from "react-native"
import { useEnter } from "../lib/motion.ts"
import { TooltipContext } from "../lib/tooltip.ts"
import { useTheme } from "../theme.tsx"
import { Hug } from "../lib/hug.tsx"

export type TooltipProps = InputPropsOf<typeof TooltipContract> & {
  /** Exactly one Button. */
  children: ReactNode
}

/** How long the hint stays after a long press. */
const SHOW_MS = 1500

/**
 * Touch has no hover, so the hint is the button's accessibility hint, and a long press shows it beside the
 * button for a moment. Same text as @dna/web's tooltip.
 */
export function Tooltip(props: TooltipProps) {
  const p = parseProps(TooltipContract, props)
  const { tokens, color } = useTheme()
  const [shown, setShown] = useState(false)
  const enter = useEnter(shown)
  useEffect(() => {
    if (!shown) return
    const t = setTimeout(() => setShown(false), SHOW_MS)
    return () => clearTimeout(t)
  }, [shown])
  const gap = tokens.space["2xs"]
  const side: Record<typeof p.placement, ViewStyle> = {
    top: { bottom: "100%", marginBottom: gap, left: 0 },
    bottom: { top: "100%", marginTop: gap, left: 0 },
    start: { end: "100%", marginEnd: gap, top: 0 },
    end: { start: "100%", marginStart: gap, top: 0 },
  }
  const s = tokens.text["label.sm"]
  return (
    <Hug>
      <View testID="dna:Tooltip">
        <TooltipContext value={{ hint: p.text, show: () => setShown(true) }}>{props.children}</TooltipContext>
        {shown && (
          <Animated.View
            testID="dna:TooltipBubble"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={{
              position: "absolute",
              ...side[p.placement],
              paddingHorizontal: tokens.space.xs,
              paddingVertical: tokens.space["3xs"],
              backgroundColor: color.bg.raised,
              borderWidth: tokens.borderWidth.default,
              borderColor: color.border.default,
              boxShadow: tokens.shadow.overlay,
              ...enter,
            }}
          >
            <Text numberOfLines={1} style={{ ...s, fontWeight: s.fontWeight as "500", color: color.fg.default }}>
              {p.text}
            </Text>
          </Animated.View>
        )}
      </View>
    </Hug>
  )
}
