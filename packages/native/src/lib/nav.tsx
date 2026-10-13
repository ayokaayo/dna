import type { PropsOf, TopNavContract } from "@dna/contracts"
import type { ReactNode } from "react"
import { Pressable, Text, View, type GestureResponderEvent } from "react-native"
import { CounterMark } from "../components/Counter.tsx"
import { ICONS } from "../components/Icon.tsx"
import { useTheme } from "../theme.tsx"
import { follow } from "./href.ts"

type Item = PropsOf<typeof TopNavContract>["items"][number]
type Face = Pick<Item, "label" | "icon" | "count" | "badge" | "isDisabled">

/** A row's accessible name: its label, then its count and tag, as on @dna/web. */
export const navName = (item: Pick<Item, "label" | "count" | "badge">) => [item.label, item.count, item.badge].filter((x) => x !== undefined).join(", ")

/**
 * What a navigation row shows, as on @dna/web: icon (muted), label, count and tag (a dashed pill). `bare` is a
 * collapsed sidebar, which shows only the icon; `end` follows, such as a section's chevron.
 */
export function NavFace({ item, filled, bare = false, end }: { item: Face; filled: boolean; bare?: boolean; end?: ReactNode }) {
  const { tokens, color } = useTheme()
  const label = tokens.text["label.md"]
  const small = tokens.text["label.sm"]
  const Glyph = item.icon ? ICONS[item.icon] : null
  const fg = item.isDisabled ? color.fg.disabled : color.fg.default
  return (
    <>
      {Glyph && <Glyph size={tokens.iconSize.md} color={item.isDisabled ? color.fg.disabled : color.fg.muted} />}
      {!bare && (
        <>
          <Text numberOfLines={1} style={{ ...label, fontWeight: label.fontWeight as "400", color: fg, flex: 1 }}>
            {item.label}
          </Text>
          {item.count !== undefined && <CounterMark value={item.count} tone={filled ? "surface" : "neutral"} />}
          {item.badge && (
            <View style={{ borderWidth: tokens.borderWidth.default, borderStyle: "dashed", borderColor: color.border.default, borderRadius: tokens.radius.full, paddingHorizontal: tokens.space["2xs"] }}>
              <Text style={{ ...small, fontWeight: small.fontWeight as "400", color: fg }}>{item.badge}</Text>
            </View>
          )}
          {end}
        </>
      )}
    </>
  )
}

/**
 * One destination of a Sidebar (a row that fills when current) or a TopNav (a line tab, underlined when
 * current), as on @dna/web. The current item reads as selected.
 */
export function NavLink({ item, isCurrent, look, bare, onNavigate, onFollow, onLongPress }: {
  item: Pick<Item, "id" | "href" | "isDisabled"> & Face
  isCurrent: boolean
  look: "row" | "tab"
  bare?: boolean
  onNavigate?: ((id: string) => void) | undefined
  onFollow?: (() => void) | undefined
  onLongPress?: ((e: GestureResponderEvent) => void) | undefined
}) {
  return (
    <Pressable
      testID="dna:NavLink"
      {...(onLongPress && { onLongPress })}
      role="link"
      accessibilityLabel={navName(item)}
      accessibilityState={{ selected: isCurrent, disabled: item.isDisabled }}
      disabled={item.isDisabled}
      onPress={() => {
        onFollow?.()
        follow(item.href, onNavigate && (() => onNavigate(item.id)))
      }}
      style={look === "row" ? { alignSelf: "stretch" } : undefined}
    >
      {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => {
        const filled = look === "row" && !item.isDisabled && (isCurrent || pressed || hovered === true)
        return (
          <NavRow look={look} filled={filled} underlined={look === "tab" && isCurrent}>
            <NavFace item={item} filled={filled} {...(bare !== undefined && { bare })} />
          </NavRow>
        )
      }}
    </Pressable>
  )
}

/** A row's box: size.nav.md tall with the icon where a collapsed rail centres it, or a size.bar.md line tab. */
export function NavRow({ look, filled, underlined = false, children }: { look: "row" | "tab"; filled: boolean; underlined?: boolean; children: ReactNode }) {
  const { tokens, color } = useTheme()
  const rowPad = (tokens.navSize.md - tokens.iconSize.md) / 2
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: look === "row" ? tokens.space.sm : tokens.space["2xs"],
        height: look === "row" ? tokens.navSize.md : tokens.barSize.md,
        paddingLeft: look === "row" ? rowPad : tokens.space.sm,
        paddingRight: tokens.space.sm,
        borderRadius: look === "row" ? tokens.radius.md : 0,
        backgroundColor: filled ? color.bg.neutral : "transparent",
        ...(look === "tab" && { borderBottomWidth: tokens.borderWidth.focus, borderBottomColor: underlined ? color.fg.default : "transparent" }),
      }}
    >
      {children}
    </View>
  )
}
