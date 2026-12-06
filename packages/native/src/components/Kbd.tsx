import { KbdContract, keyGlyph, keySpoken, parseProps, type InputPropsOf } from "@dna/contracts"
import { Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { Hug } from "../lib/hug.tsx"

export type KbdProps = InputPropsOf<typeof KbdContract>

export function Kbd(props: KbdProps) {
  const p = parseProps(KbdContract, props)
  const { tokens, color } = useTheme()
  const label = tokens.text["label.sm"]
  const cap = tokens.iconSize.lg
  return (
    <Hug>
      <View
        testID="dna:Kbd"
        accessible
        accessibilityLabel={p.keys.map(keySpoken).join(" ")}
        style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["3xs"] }}
      >
        {p.keys.map((key, i) => (
          <View
            key={i}
            style={{
              height: cap,
              minWidth: cap,
              paddingHorizontal: tokens.space["3xs"],
              alignItems: "center",
              justifyContent: "center",
              borderRadius: tokens.radius.sm,
              borderWidth: tokens.borderWidth.default,
              borderColor: color.border.default,
              backgroundColor: color.bg.sunken,
            }}
          >
            <Text style={{ ...label, fontFamily: tokens.text["code.md"].fontFamily, fontWeight: label.fontWeight as "500", color: color.fg.muted }}>
              {keyGlyph(key)}
            </Text>
          </View>
        ))}
      </View>
    </Hug>
  )
}
