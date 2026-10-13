import { parseProps, SourcesContract, type InputPropsOf } from "@dna/contracts"
import { Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { Link } from "./Link.tsx"

export type SourcesProps = InputPropsOf<typeof SourcesContract>

/** Numbered links with their site, as on @dna/web. Full URLs open in the browser, like Link. */
export function Sources(props: SourcesProps) {
  const p = parseProps(SourcesContract, props)
  const { tokens, color } = useTheme()
  const t = (name: "label.sm" | "body.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  return (
    <View testID="dna:Sources" role="list" accessibilityLabel={p.label} style={{ gap: tokens.space.xs }}>
      <Text aria-hidden style={{ ...t("label.sm"), color: color.fg.muted }}>{p.label}</Text>
      {p.items.map((s, i) => (
        <View key={s.id} role="listitem" style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs }}>
          <Text aria-hidden style={{ ...t("label.sm"), minWidth: 20, textAlign: "center", paddingHorizontal: tokens.space["3xs"], borderRadius: tokens.radius.sm, backgroundColor: color.bg.neutral, color: color.fg.muted }}>
            {i + 1}
          </Text>
          <View style={{ flexShrink: 1 }}>
            <Link label={s.title} href={s.href} style="body.sm" />
          </View>
          {s.site && <Text numberOfLines={1} style={{ ...t("body.sm"), color: color.fg.muted, flexShrink: 1 }}>{s.site}</Text>}
        </View>
      ))}
    </View>
  )
}
