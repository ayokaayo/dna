import { parseProps, SearchBarContract, type InputPropsOf } from "@dna/contracts"
import { use, useEffect, useRef, useState } from "react"
import { Pressable, TextInput, View } from "react-native"
import { NavRow } from "../lib/nav.tsx"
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
        onPress={() => {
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
  const field = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: lg ? tokens.space.sm : tokens.space.xs,
        height: lg ? tokens.controlSize.lg : tokens.controlSize.md,
        paddingHorizontal: lg ? tokens.space.md : tokens.space.sm,
        backgroundColor: color.bg.surface,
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
