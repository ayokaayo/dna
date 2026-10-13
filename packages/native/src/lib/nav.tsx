import type { PropsOf, TopNavContract } from "@dna/contracts"
import { Pressable, Text, View } from "react-native"
import { CounterMark } from "../components/Counter.tsx"
import { ICONS } from "../components/Icon.tsx"
import { useTheme } from "../theme.tsx"
import { follow } from "./href.ts"

type Item = PropsOf<typeof TopNavContract>["items"][number]

/**
 * One destination of a Sidebar (a filled row with a bar at its start when current) or a TopNav (a line tab,
 * underlined when current), as on @dna/web. The current item reads as selected.
 */
export function NavLink({ item, isCurrent, look, onNavigate, onFollow }: {
  item: Item
  isCurrent: boolean
  look: "row" | "tab"
  onNavigate?: ((id: string) => void) | undefined
  onFollow?: (() => void) | undefined
}) {
  const { tokens, color } = useTheme()
  const label = tokens.text["label.md"]
  const Glyph = item.icon ? ICONS[item.icon] : null
  return (
    <Pressable
      testID="dna:NavLink"
      role="link"
      accessibilityLabel={item.count === undefined ? item.label : `${item.label}, ${item.count}`}
      accessibilityState={{ selected: isCurrent, disabled: item.isDisabled }}
      disabled={item.isDisabled}
      onPress={() => {
        onFollow?.()
        follow(item.href, onNavigate && (() => onNavigate(item.id)))
      }}
      style={look === "row" ? { alignSelf: "stretch" } : undefined}
    >
      {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => {
        const fg = item.isDisabled ? color.fg.disabled : isCurrent || pressed || hovered ? color.fg.default : color.fg.muted
        const fill = look === "row" && !item.isDisabled && (isCurrent || pressed || hovered) ? color.bg.neutral : "transparent"
        const mark = look === "row" ? { borderLeftWidth: tokens.borderWidth.focus, borderLeftColor: isCurrent ? color.fg.default : "transparent" } : { borderBottomWidth: tokens.borderWidth.focus, borderBottomColor: isCurrent ? color.fg.default : "transparent" }
        return (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: look === "row" ? tokens.space.xs : tokens.space["2xs"],
              height: look === "row" ? tokens.controlSize.md : tokens.controlSize.lg,
              paddingHorizontal: tokens.space.sm,
              borderRadius: look === "row" ? tokens.radius.md : 0,
              backgroundColor: fill,
              ...mark,
            }}
          >
            {Glyph && <Glyph size={tokens.iconSize.md} color={fg} />}
            <Text numberOfLines={1} style={{ ...label, fontWeight: label.fontWeight as "400", color: fg, flexShrink: 1 }}>
              {item.label}
            </Text>
            {item.count !== undefined && <CounterMark value={item.count} tone={fill === "transparent" ? "neutral" : "surface"} />}
          </View>
        )
      }}
    </Pressable>
  )
}
