import { ContextMeterContract, contextLevel, formatTokens, parseProps, type ContextLevel, type InputPropsOf } from "@dna/contracts"
import { Text, View } from "react-native"
import Svg, { Circle } from "react-native-svg"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"

export type ContextMeterProps = InputPropsOf<typeof ContextMeterContract> & { onAction?: () => void }

const WARNING: Record<Exclude<ContextLevel, "ok">, string> = {
  warning: "Filling up. The agent may soon forget the start of the chat.",
  danger: "Nearly full. The agent will forget the start of the chat.",
}

/** How much of the model's context is used, as on @dna/web: a ring and a percentage, or in full the count, a bar and what fills it. */
export function ContextMeter(props: ContextMeterProps) {
  const p = parseProps(ContextMeterContract, props)
  const { tokens, color } = useTheme()
  const share = Math.min(p.used / p.limit, 1)
  const percent = Math.round(share * 100)
  const level = contextLevel(p.used, p.limit)
  const tone = { ok: color.fg.default, warning: color.fg.warning, danger: color.fg.danger }[level]
  const count = `${formatTokens(p.used)} of ${formatTokens(p.limit)} tokens, ${percent}%`
  const t = (name: "label.sm" | "label.md" | "body.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  const meter = {
    role: "meter" as const,
    accessible: true,
    accessibilityLabel: p.label,
    accessibilityValue: { min: 0, max: 100, now: percent, text: p.variant === "compact" && level !== "ok" ? `${count}. ${WARNING[level]}` : count },
  }
  if (p.variant === "compact") {
    const size = tokens.iconSize.md
    const r = 7
    const c = 2 * Math.PI * r
    return (
      // The outer row hugs the meter without pinning alignSelf, so a composer's centred tool row centres it.
      <View style={{ flexDirection: "row" }}>
        <View testID="dna:ContextMeter" {...meter} style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"] }}>
          <Svg width={size} height={size} viewBox="0 0 18 18" style={{ transform: [{ rotate: "-90deg" }] }}>
            <Circle cx={9} cy={9} r={r} fill="none" strokeWidth={2.5} stroke={color.border.default} />
            <Circle cx={9} cy={9} r={r} fill="none" strokeWidth={2.5} stroke={tone} strokeLinecap="round" strokeDasharray={`${share * c} ${c}`} />
          </Svg>
          <Text style={{ ...t("label.sm"), color: level === "ok" ? color.fg.muted : tone, fontVariant: ["tabular-nums"] }}>{percent}%</Text>
        </View>
      </View>
    )
  }
  return (
    <View testID="dna:ContextMeter" style={{ gap: tokens.space.sm }}>
      <View testID="dna:ContextMeterBar" {...meter} style={{ gap: tokens.space.xs }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: tokens.space.sm }}>
          <Text style={{ ...t("label.md"), color: color.fg.default }}>{p.label}</Text>
          <Text style={{ ...t("label.md"), color: color.fg.muted, fontVariant: ["tabular-nums"] }}>
            {`${formatTokens(p.used)} / ${formatTokens(p.limit)} · `}
            <Text style={{ color: level === "ok" ? color.fg.muted : tone }}>{percent}%</Text>
          </Text>
        </View>
        <View style={{ height: tokens.space["2xs"], borderRadius: tokens.radius.full, backgroundColor: color.bg.neutral, overflow: "hidden" }}>
          <View style={{ width: `${share * 100}%`, height: "100%", borderRadius: tokens.radius.full, backgroundColor: tone }} />
        </View>
      </View>
      {p.breakdown && p.breakdown.length > 0 && (
        <View style={{ gap: tokens.space["3xs"] }}>
          {p.breakdown.map((b) => (
            <View key={b.label} accessible accessibilityLabel={`${b.label}, ${formatTokens(b.tokens)} tokens`} style={{ flexDirection: "row", justifyContent: "space-between", gap: tokens.space.sm }}>
              <Text style={{ ...t("label.sm"), color: color.fg.muted }}>{b.label}</Text>
              <Text style={{ ...t("label.sm"), color: color.fg.default, fontVariant: ["tabular-nums"] }}>{formatTokens(b.tokens)}</Text>
            </View>
          ))}
        </View>
      )}
      {level !== "ok" && (
        <View style={{ alignItems: "flex-start", gap: tokens.space.xs }}>
          <Text style={{ ...t("body.sm"), color: tone }}>{WARNING[level]}</Text>
          {p.actionLabel && <Button label={p.actionLabel} size="sm" onPress={() => props.onAction?.()} />}
        </View>
      )}
    </View>
  )
}
