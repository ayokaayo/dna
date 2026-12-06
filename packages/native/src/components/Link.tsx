import { LinkContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Linking, Pressable, Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"
import { Hug } from "../lib/hug.tsx"

export type LinkProps = InputPropsOf<typeof LinkContract> & { onPress?: () => void }

const hasScheme = (href: string) => /^[a-z][a-z0-9+.-]*:/i.test(href)

export function Link(props: LinkProps) {
  const p = parseProps(LinkContract, props)
  const { tokens, color } = useTheme()
  const style = tokens.text[p.style]
  const Start = p.iconStart ? ICONS[p.iconStart] : null
  const End = p.external ? ICONS["external-link"] : p.iconEnd ? ICONS[p.iconEnd] : null
  const glyph = tokens.iconSize.sm
  return (
    <Hug>
      <Pressable
        testID="dna:Link"
        role="link"
        accessibilityLabel={p.external ? `${p.label}, opens in your browser` : p.label}
        onPress={() => {
          if (props.onPress) props.onPress()
          else if (hasScheme(p.href)) void Linking.openURL(p.href)
        }}
       
      >
        {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
          <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"] }}>
            {Start && <Start size={glyph} color={color.fg.default} />}
            <Text
              style={{
                ...style,
                fontWeight: style.fontWeight as "400",
                color: color.fg.default,
                textDecorationLine: "underline",
                // The underline is a quiet grey at rest and takes the text colour when pressed, as on the web.
                textDecorationColor: pressed || hovered ? color.fg.default : color.border.control,
              }}
            >
              {p.label}
            </Text>
            {End && <End size={glyph} color={color.fg.default} />}
          </View>
        )}
      </Pressable>
    </Hug>
  )
}
