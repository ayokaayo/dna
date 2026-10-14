import { BadgeContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Text, View } from "react-native"
import { toneFill, toneText } from "../lib/tone.ts"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"
import { Hug } from "../lib/hug.tsx"

export type BadgeProps = InputPropsOf<typeof BadgeContract>

export function Badge(props: BadgeProps) {
  const p = parseProps(BadgeContract, props)
  const { tokens, color } = useTheme()
  const t = tokens.text["label.sm"]
  const text = { ...t, fontWeight: t.fontWeight as "400", fontVariant: ["tabular-nums" as const] }
  // A multi-part badge sits on the neutral fill so each part's tone reads against the same ground.
  const fill = toneFill(color, p.parts ? "neutral" : p.tone)
  const Start = p.iconStart ? ICONS[p.iconStart] : null
  return (
    <Hug>
      <View
        testID="dna:Badge"
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: tokens.space.xs,
          paddingHorizontal: tokens.space.xs,
          paddingVertical: tokens.space["3xs"],
          borderRadius: tokens.radius.sm,
          backgroundColor: fill,
        }}
      >
        {Start && (
          <View aria-hidden importantForAccessibility="no-hide-descendants">
            <Start size={tokens.iconSize.sm} color={toneText(color, p.tone)} />
          </View>
        )}
        {p.parts ? (
          p.parts.map((part, i) => (
            <Text key={i} style={{ ...text, color: toneText(color, part.tone) }}>
              {part.text}
            </Text>
          ))
        ) : (
          <Text style={{ ...text, color: toneText(color, p.tone) }}>{p.label}</Text>
        )}
      </View>
    </Hug>
  )
}
