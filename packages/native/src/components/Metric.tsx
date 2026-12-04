import { MetricContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"

export type MetricProps = InputPropsOf<typeof MetricContract>

const TREND = { up: { icon: "arrow-up", word: "up" }, down: { icon: "arrow-down", word: "down" }, flat: { icon: "minus", word: "no change" } } as const

/** One number with its name and how it moved, as on @dna/web. Read as one line: label, value, then the change in words. */
export function Metric(props: MetricProps) {
  const p = parseProps(MetricContract, props)
  const { tokens, color } = useTheme()
  const [width, setWidth] = useState<number | undefined>(undefined)
  const t = (name: "label.md" | "display.md" | "heading.md" | "label.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  const tone = p.change ? { positive: color.fg.success, negative: color.fg.danger, neutral: color.fg.muted }[p.change.sentiment] : color.fg.muted
  const Arrow = p.change ? ICONS[TREND[p.change.direction].icon] : null
  const spoken = `${p.label}, ${p.value}${p.change ? `, ${TREND[p.change.direction].word}, ${p.change.label}` : ""}`
  return (
    <View
      testID="dna:Metric"
      accessible
      accessibilityLabel={spoken}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        gap: tokens.space["2xs"],
        minWidth: 0,
        ...(p.boxed && {
          padding: tokens.space.md,
          backgroundColor: color.bg.surface,
          borderWidth: tokens.borderWidth.default,
          borderColor: color.border.default,
          borderRadius: tokens.radius.md,
        }),
      }}
    >
      <Text style={{ ...t("label.md"), color: color.fg.muted }}>{p.label}</Text>
      {/* In a narrow cell (two to a phone row) the value steps down to heading.md, as on @dna/web: below 5.75 times display.md, so larger type steps down sooner. */}
      <Text style={{ ...t(width !== undefined && width < tokens.text["display.md"].fontSize * 5.75 ? "heading.md" : "display.md"), color: color.fg.default, fontVariant: ["tabular-nums"] }}>{p.value}</Text>
      {p.change && Arrow && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"] }}>
          <Arrow size={tokens.iconSize.sm} color={tone} />
          <Text style={{ ...t("label.sm"), color: tone, fontVariant: ["tabular-nums"] }}>{p.change.label}</Text>
        </View>
      )}
    </View>
  )
}
