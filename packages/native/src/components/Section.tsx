import { parseProps, SectionContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { Text, View } from "react-native"
import { useTheme } from "../theme.tsx"

export type SectionProps = InputPropsOf<typeof SectionContract> & {
  children?: ReactNode
  /** Beside the heading: a link such as View all, a button or a menu. */
  actions?: ReactNode
}

/** A titled part of a page, as on @dna/web: named by its heading, unboxed. */
export function Section(props: SectionProps) {
  const p = parseProps(SectionContract, props)
  const { tokens, color } = useTheme()
  const t = (name: "heading.sm" | "body.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  return (
    <View testID="dna:Section" role="region" accessibilityLabel={p.title} style={{ gap: tokens.space.sm, minWidth: 0 }}>
      <View style={{ gap: tokens.space["2xs"], minWidth: 0 }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: tokens.space.xs }}>
          <Text role="heading" aria-level={p.level} style={{ ...t("heading.sm"), color: color.fg.default, flexShrink: 1 }}>
            {p.title}
          </Text>
          {props.actions && <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs }}>{props.actions}</View>}
        </View>
        {p.description && <Text style={{ ...t("body.sm"), color: color.fg.muted }}>{p.description}</Text>}
      </View>
      {props.children && <View style={{ gap: tokens.space.sm, minWidth: 0 }}>{props.children}</View>}
    </View>
  )
}
