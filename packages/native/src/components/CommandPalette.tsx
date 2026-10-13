import { CommandPaletteContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Children, isValidElement, useState, type ReactNode } from "react"
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native"
import { GhostView } from "../lib/ghost.tsx"
import { follow } from "../lib/href.ts"
import { CommandPaletteContext } from "../lib/palette.ts"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"

export type CommandPaletteProps = InputPropsOf<typeof CommandPaletteContract> & {
  /** What opens it: the app's SearchBar, or a button. Phones have no ⌘K. */
  trigger?: ReactNode
  onRun?: (id: string) => void
  /** Called instead of following a command's href, for in-app routing. */
  onNavigate?: (id: string) => void
  onOpenChange?: (open: boolean) => void
}

/**
 * The same palette as @dna/web, full screen: a field at the top with Cancel, then the results in groups. Phones
 * have no ⌘K, so the trigger opens it, and shortcuts are not drawn.
 */
export function CommandPalette(props: CommandPaletteProps) {
  const p = parseProps(CommandPaletteContract, props)
  const { tokens, color } = useTheme()
  const [open, setOpenState] = useState(p.defaultOpen)
  const [query, setQuery] = useState("")
  const setOpen = (next: boolean) => {
    setOpenState(next)
    if (!next) setQuery("")
    props.onOpenChange?.(next)
  }
  const t = (name: "label.sm" | "label.md" | "body.md") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  const q = query.trim().toLocaleLowerCase()
  const groups = p.groups
    .map((g) => ({ ...g, items: g.items.filter((i) => [i.label, ...(i.keywords ?? [])].some((w) => w.toLocaleLowerCase().includes(q))) }))
    .filter((g) => g.items.length > 0)
  const Glass = ICONS.search
  // While its trigger is a loading ghost, the palette stays shut.
  const [child] = Children.toArray(props.trigger)
  const ghosted = isValidElement(child) && child.type === GhostView

  return (
    <CommandPaletteContext value={{ open: () => setOpen(true), label: p.label, shortcut: false }}>
      {props.trigger}
      <Modal testID="dna:CommandPaletteSheet" visible={open && !ghosted} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View testID="dna:CommandPalette" role="dialog" accessibilityLabel={p.label} aria-modal style={{ flex: 1, backgroundColor: color.bg.raised }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.sm, height: tokens.barSize.md, paddingHorizontal: tokens.space.md, borderBottomWidth: tokens.borderWidth.default, borderBottomColor: color.border.default }}>
            <Glass size={tokens.iconSize.lg} color={color.fg.muted} />
            <TextInput
              role="searchbox"
              accessibilityLabel={p.placeholder}
              placeholder={p.placeholder}
              placeholderTextColor={color.fg.muted}
              autoFocus
              value={query}
              onChangeText={setQuery}
              returnKeyType="go"
              style={{ ...t("body.md"), flex: 1, color: color.fg.default, padding: 0 }}
            />
            <Pressable role="button" accessibilityLabel="Cancel" onPress={() => setOpen(false)} hitSlop={tokens.space.xs}>
              <Text style={{ ...t("label.md"), color: color.fg.accent }}>Cancel</Text>
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: tokens.space.xs, gap: tokens.space.xs }}>
            {groups.length === 0 && <Text style={{ ...t("label.md"), color: color.fg.muted, textAlign: "center", paddingVertical: tokens.space.lg }}>{p.emptyLabel}</Text>}
            {groups.map((g) => (
              <View key={g.label} role="group" accessibilityLabel={g.label} style={{ gap: tokens.space["3xs"] }}>
                <Text role="heading" style={{ ...t("label.sm"), color: color.fg.muted, paddingHorizontal: tokens.space.sm, paddingTop: tokens.space.xs, paddingBottom: tokens.space["3xs"] }}>{g.label}</Text>
                {g.items.map((i) => {
                  const Glyph = i.icon ? ICONS[i.icon] : null
                  const fg = i.isDisabled ? color.fg.disabled : color.fg.default
                  return (
                    <Pressable
                      key={i.id}
                      role="menuitem"
                      accessibilityLabel={i.description ? `${i.label}, ${i.description}` : i.label}
                      accessibilityState={{ disabled: i.isDisabled }}
                      disabled={i.isDisabled}
                      onPress={() => {
                        setOpen(false)
                        if (i.href) follow(i.href, props.onNavigate && (() => props.onNavigate!(i.id)))
                        else props.onRun?.(i.id)
                      }}
                      style={({ pressed }) => ({
                        flexDirection: "row",
                        alignItems: "center",
                        gap: tokens.space.sm,
                        minHeight: tokens.controlSize.lg,
                        paddingHorizontal: tokens.space.sm,
                        borderRadius: tokens.radius.md,
                        backgroundColor: pressed ? color.bg.neutral : "transparent",
                      })}
                    >
                      {Glyph && <Glyph size={tokens.iconSize.md} color={i.isDisabled ? color.fg.disabled : color.fg.muted} />}
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={{ ...t("label.md"), color: fg }}>{i.label}</Text>
                        {i.description && <Text numberOfLines={1} style={{ ...t("label.sm"), color: color.fg.muted }}>{i.description}</Text>}
                      </View>
                    </Pressable>
                  )
                })}
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </CommandPaletteContext>
  )
}
