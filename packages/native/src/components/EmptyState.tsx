import { EmptyStateContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Children, type ReactNode } from "react"
import { Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"

export type EmptyStateProps = InputPropsOf<typeof EmptyStateContract> & {
  /** The action that fills the empty space, and an optional second one. */
  actions?: ReactNode
  visual?: ReactNode
}

export function EmptyState(props: EmptyStateProps) {
  const p = parseProps(EmptyStateContract, props)
  const { tokens, color } = useTheme()
  const t = (name: "heading.sm" | "body.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  const Glyph = ICONS[p.icon]
  return (
    <View testID="dna:EmptyState" style={{ alignItems: "center", gap: tokens.space.md, paddingHorizontal: tokens.space.lg, paddingVertical: tokens.space["2xl"] }}>
      {Children.toArray(props.visual).length > 0 ? <View style={{ width: "100%", maxWidth: tokens.controlSize.lg * 7, alignItems: "center" }}>{props.visual}</View> : <View aria-hidden importantForAccessibility="no-hide-descendants">
        <Glyph size={tokens.iconSize.lg * 2} color={color.fg.muted} weight="duotone" />
      </View>}
      <View style={{ alignItems: "center", gap: tokens.space["2xs"], maxWidth: 480 }}>
        <Text role="heading" aria-level={p.level} style={{ ...t("heading.sm"), color: color.fg.default, textAlign: "center" }}>
          {p.title}
        </Text>
        {p.description && <Text style={{ ...t("body.sm"), color: color.fg.muted, textAlign: "center" }}>{p.description}</Text>}
      </View>
      {props.actions && <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: tokens.space.xs }}>{props.actions}</View>}
    </View>
  )
}
