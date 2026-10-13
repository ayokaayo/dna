import { ListItemContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Pressable, Text, View } from "react-native"
import { follow } from "../lib/href.ts"
import { useTheme } from "../theme.tsx"
import { Avatar } from "./Avatar.tsx"
import { ICONS } from "./Icon.tsx"

export type ListItemProps = InputPropsOf<typeof ListItemContract> & { onPress?: () => void }

/** One row of a List. With href the whole row is one link, named by its title. */
export function ListItem(props: ListItemProps) {
  const p = parseProps(ListItemContract, props)
  const { tokens, color } = useTheme()
  const t = (name: "label.md" | "label.sm" | "body.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  const Glyph = p.icon ? ICONS[p.icon] : null
  const Chevron = ICONS["chevron-right"]
  const fg = p.isDisabled ? color.fg.disabled : color.fg.default
  const muted = p.isDisabled ? color.fg.disabled : color.fg.muted
  const linked = p.href !== undefined || props.onPress !== undefined
  const row = (bg: string) => (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: tokens.space.sm,
        paddingHorizontal: tokens.space.md,
        paddingVertical: tokens.space.xs,
        minHeight: tokens.controlSize.lg,
        backgroundColor: bg,
      }}
    >
      {Glyph && (
        <View aria-hidden importantForAccessibility="no-hide-descendants">
          <Glyph size={tokens.iconSize.lg} color={fg} weight="duotone" />
        </View>
      )}
      {p.avatar && <Avatar name={p.avatar.name} {...(p.avatar.src && { src: p.avatar.src })} size="md" decorative />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ ...t("label.md"), color: fg }}>{p.title}</Text>
        {p.description && <Text numberOfLines={1} style={{ ...t("body.sm"), color: muted }}>{p.description}</Text>}
      </View>
      {p.meta && <Text style={{ ...t("label.sm"), color: muted, fontVariant: ["tabular-nums"] }}>{p.meta}</Text>}
      {linked && (
        <View aria-hidden importantForAccessibility="no-hide-descendants">
          <Chevron size={tokens.iconSize.sm} color={muted} />
        </View>
      )}
    </View>
  )
  if (!linked) return <View testID="dna:ListItem" accessible accessibilityState={{ disabled: p.isDisabled }}>{row("transparent")}</View>
  return (
    <Pressable
      testID="dna:ListItem"
      role="link"
      accessibilityLabel={[p.title, p.description, p.meta].filter(Boolean).join(", ")}
      accessibilityState={{ disabled: p.isDisabled }}
      disabled={p.isDisabled}
      onPress={() => follow(p.href, props.onPress)}
    >
      {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) =>
        row(p.isDisabled ? "transparent" : pressed ? color.bg["neutral-hover"] : hovered ? color.bg.neutral : "transparent")
      }
    </Pressable>
  )
}
