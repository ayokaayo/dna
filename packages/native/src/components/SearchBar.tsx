import { parseProps, SearchBarContract, type InputPropsOf } from "@dna/contracts"
import { use, useEffect, useRef, useState } from "react"
import { Pressable, Text, TextInput, View, type GestureResponderEvent } from "react-native"
import { NavRow } from "../lib/nav.tsx"
import { CommandPaletteContext } from "../lib/palette.ts"
import { SidebarContext } from "../lib/shell.ts"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"

export type SearchBarProps = InputPropsOf<typeof SearchBarContract> & {
  onChange?: (value: string) => void
  onSubmit?: (value: string) => void
}

/**
 * The app's search, as on @dna/web: a magnifier and the field; lg sits on a soft ring. Phones have no ⌘K, so
 * no keycaps show. In a collapsed sidebar it is a magnifier that opens the sidebar and focuses the field.
 */
export function SearchBar(props: SearchBarProps) {
  const p = parseProps(SearchBarContract, props)
  const { tokens, color } = useTheme()
  const sidebar = use(SidebarContext)
  const palette = use(CommandPaletteContext)
  const input = useRef<TextInput>(null)
  const [focusNext, setFocusNext] = useState(false)
  const [focused, setFocused] = useState(false)
  const Glass = ICONS.search
  useEffect(() => {
    if (focusNext && !sidebar?.collapsed) {
      input.current?.focus()
      setFocusNext(false)
    }
  }, [focusNext, sidebar?.collapsed])

  if (sidebar?.collapsed) {
    return (
      <Pressable
        testID="dna:SearchBar"
        role="button"
        accessibilityLabel={p.label}
        {...(sidebar.tip && { onLongPress: (e: GestureResponderEvent) => sidebar.tip!(p.label, e) })}
        onPress={() => {
          if (palette) return palette.open()
          sidebar.expand()
          setFocusNext(true)
        }}
      >
        {({ pressed }: { pressed: boolean }) => (
          <NavRow look="row" filled={pressed}>
            <Glass size={tokens.iconSize.md} color={color.fg.muted} />
          </NavRow>
        )}
      </Pressable>
    )
  }
  const lg = p.size === "lg"
  const text = tokens.text[lg ? "body.md" : "label.md"]
  const box = {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: lg ? tokens.space.sm : tokens.space.xs,
    height: lg ? tokens.controlSize.lg : tokens.controlSize.md,
    paddingHorizontal: lg ? tokens.space.md : tokens.space.sm,
    backgroundColor: color.bg.field,
    borderRadius: lg ? tokens.radius.lg : tokens.radius.md,
    ...(lg && { boxShadow: tokens.shadow.raised }),
  }
  // Under a CommandPalette the field is a button that opens it: same look, the placeholder as its text.
  const field = palette ? (
    <Pressable
      role="button"
      accessibilityLabel={p.label}
      onPress={palette.open}
      style={({ pressed }) => ({ ...box, borderWidth: tokens.borderWidth.default, borderColor: pressed ? color.border["control-hover"] : color.border.control })}
    >
      <Glass size={lg ? tokens.iconSize.lg : tokens.iconSize.md} color={color.fg.muted} />
      <Text numberOfLines={1} style={{ ...text, fontWeight: text.fontWeight as "400", flex: 1, color: color.fg.muted }}>
        {p.placeholder ?? p.label}
      </Text>
    </Pressable>
  ) : (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: lg ? tokens.space.sm : tokens.space.xs,
        height: lg ? tokens.controlSize.lg : tokens.controlSize.md,
        paddingHorizontal: lg ? tokens.space.md : tokens.space.sm,
        backgroundColor: focused ? color.bg.surface : color.bg.field,
        borderWidth: focused ? tokens.borderWidth.focus : tokens.borderWidth.default,
        borderColor: focused ? color.border.focus : color.border.control,
        borderRadius: lg ? tokens.radius.lg : tokens.radius.md,
        ...(lg && { boxShadow: tokens.shadow.raised }),
      }}
    >
      <Glass size={lg ? tokens.iconSize.lg : tokens.iconSize.md} color={color.fg.muted} />
      <TextInput
        ref={input}
        role="searchbox"
        accessibilityLabel={p.label}
        placeholder={p.placeholder ?? p.label}
        placeholderTextColor={color.fg.muted}
        returnKeyType="search"
        {...(p.defaultValue !== undefined && { defaultValue: p.defaultValue })}
        {...(props.onChange && { onChangeText: props.onChange })}
        onSubmitEditing={(e) => props.onSubmit?.(e.nativeEvent.text)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ ...text, fontWeight: text.fontWeight as "400", flex: 1, color: color.fg.default, padding: 0 }}
      />
    </View>
  )
  if (!lg) return <View testID="dna:SearchBar">{field}</View>
  return (
    <View testID="dna:SearchBar" style={{ padding: tokens.space["2xs"], backgroundColor: color.bg.neutral, borderWidth: tokens.borderWidth.default, borderColor: color.border.default, borderRadius: tokens.radius.xl }}>
      {field}
    </View>
  )
}
