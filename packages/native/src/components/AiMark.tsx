import { AiMarkContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"
import { Hug } from "../lib/hug.tsx"

export type AiMarkProps = InputPropsOf<typeof AiMarkContract>

/** The DNA mark that says "made by AI", as on @dna/web: with its label on the neutral fill, alone as the glyph. */
export function AiMark(props: AiMarkProps) {
  const p = parseProps(AiMarkContract, props)
  const { tokens, color } = useTheme()
  const t = tokens.text[p.size === "md" ? "label.md" : "label.sm"]
  const Mark = ICONS.dna
  return (
    <Hug>
      <View
        testID="dna:AiMark"
        role="img"
        accessible
        accessibilityLabel={p.label}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: tokens.space["2xs"],
          ...(!p.hideLabel && { paddingHorizontal: tokens.space.xs, paddingVertical: tokens.space["3xs"], borderRadius: tokens.radius.sm, backgroundColor: color.bg.neutral }),
        }}
      >
        <Mark size={tokens.iconSize[p.size === "md" ? "md" : "sm"]} color={color.fg.default} />
        {!p.hideLabel && <Text style={{ ...t, fontWeight: t.fontWeight as "500", color: color.fg.default }}>{p.label}</Text>}
      </View>
    </Hug>
  )
}
