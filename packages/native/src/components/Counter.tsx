import { CounterContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { Hug } from "../lib/hug.tsx"

export type CounterProps = InputPropsOf<typeof CounterContract>
/** surface is for counters on a grey fill (a progress step, an index tray). Same as @dna/web. */
type Tone = CounterProps["tone"] | "surface"

/** The circle alone, for components that show a count; it is hidden from screen readers, which hear the component's label. */
export function CounterMark({ value, max = 99, tone = "neutral" }: { value: number; max?: number; tone?: Tone }) {
  const { tokens, color } = useTheme()
  const s = tokens.text["label.sm"]
  const fill = { neutral: color.bg.neutral, surface: color.bg.surface, accent: color.bg.accent, danger: color.bg.danger }[tone]
  const fg = tone === "accent" ? color.fg["on-accent"] : tone === "danger" ? color.fg["on-danger"] : color.fg.default
  const size = tokens.iconSize.lg
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height: size, minWidth: size, paddingHorizontal: tokens.space["3xs"], borderRadius: size / 2, backgroundColor: fill, alignItems: "center", justifyContent: "center" }}
    >
      <Text style={{ ...s, lineHeight: size, fontWeight: s.fontWeight as "500", color: fg, fontVariant: ["tabular-nums"] }}>{value > max ? `${max}+` : value}</Text>
    </View>
  )
}

export function Counter(props: CounterProps) {
  const p = parseProps(CounterContract, props)
  return (
    <Hug>
      <View testID="dna:Counter" accessible accessibilityLabel={p.label ? `${p.value} ${p.label}` : String(p.value)}>
        <CounterMark value={p.value} max={p.max} tone={p.tone} />
      </View>
    </Hug>
  )
}
