import { CardContract, parseProps, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { Pressable, Text, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { follow } from "../lib/href.ts"
import { useTheme } from "../theme.tsx"

export type CardProps = InputPropsOf<typeof CardContract> & {
  children?: ReactNode
  visual?: ReactNode
  /** Badges, counters or status dots beside the title. */
  meta?: ReactNode
  /** Buttons along the bottom, primary last. */
  actions?: ReactNode
  /** Called instead of opening href, for in-app navigation. */
  onPress?: () => void
}

/** One object in a box. With href the whole card is one link, named by its title. */
export function Card(props: CardProps) {
  const p = parseProps(CardContract, props)
  const { tokens, color } = useTheme()
  const t = (name: "label.sm" | "heading.sm" | "body.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  const linked = p.href !== undefined || props.onPress !== undefined
  const face = (edge: string) => (
    <View
      style={{
        gap: tokens.space.md,
        padding: tokens.space.md,
        backgroundColor: color.bg.surface,
        borderWidth: tokens.borderWidth.default,
        borderColor: edge,
        borderRadius: tokens.radius.md,
        minWidth: 0,
      }}
    >
      <EnclosedContext value>
        {props.visual}
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: tokens.space.sm }}>
          <View style={{ flex: 1, gap: tokens.space["2xs"], minWidth: 0 }}>
            {p.eyebrow && <Text style={{ ...t("label.sm"), color: color.fg.muted }}>{p.eyebrow}</Text>}
            <Text role="heading" aria-level={p.level} style={{ ...t("heading.sm"), color: color.fg.default }}>
              {p.title}
            </Text>
            {p.description && <Text style={{ ...t("body.sm"), color: color.fg.muted }}>{p.description}</Text>}
          </View>
          {props.meta && <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"] }}>{props.meta}</View>}
        </View>
        {props.children && <View style={{ gap: tokens.space.sm, minWidth: 0 }}>{props.children}</View>}
        {props.actions && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: tokens.space.xs }}>{props.actions}</View>
        )}
      </EnclosedContext>
    </View>
  )
  if (!linked) return <View testID="dna:Card">{face(color.border.default)}</View>
  return (
    <Pressable testID="dna:Card" role="link" accessibilityLabel={p.title} onPress={() => follow(p.href, props.onPress)}>
      {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => face(pressed || hovered ? color.border["control-hover"] : color.border.default)}
    </Pressable>
  )
}
