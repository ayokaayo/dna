import { parseProps, TextFieldContract, type InputPropsOf } from "@dna/contracts"
import { useId, useState } from "react"
import { Pressable, Text, TextInput, View, type KeyboardTypeOptions } from "react-native"
import { useTheme } from "../theme.tsx"
import { MessageLine, spokenMessage } from "../lib/field-message.tsx"
import { ICONS } from "./Icon.tsx"

export type TextFieldProps = InputPropsOf<typeof TextFieldContract> & {
  onChange?: (value: string) => void
  onEndAction?: () => void
}

const keyboard: Record<string, KeyboardTypeOptions> = { email: "email-address", url: "url", tel: "phone-pad" }

export function TextField(props: TextFieldProps) {
  const p = parseProps(TextFieldContract, props)
  const { tokens, color } = useTheme()
  const [focused, setFocused] = useState(false)
  const id = useId()
  const isInvalid = p.message?.tone === "error"
  const help = p.message ? spokenMessage(p.message) : p.description
  const Start = p.iconStart ? ICONS[p.iconStart] : null
  const End = p.iconEnd ? ICONS[p.iconEnd] : null
  const Action = p.endAction ? ICONS[p.endAction.icon] : null
  const iconColor = p.isDisabled ? color.fg.disabled : color.fg.muted
  const hint = [p.isRequired ? "Required" : undefined, help].filter(Boolean).join(". ")
  const t = (name: "label.md" | "body.md" | "body.sm") => {
    const s = tokens.text[name]
    return { ...s, fontWeight: s.fontWeight as "400" }
  }

  return (
    <View testID="dna:TextField" style={{ gap: tokens.space["2xs"], minWidth: 0 }}>
      <View style={{ flexDirection: "row" }}>
        <Text nativeID={`${id}-label`} style={{ ...t("label.md"), color: color.fg.default }}>
          {p.label}
        </Text>
        {/* The marker is visual only; required state reaches screen readers through the hint. */}
        {p.isRequired && (
          <Text aria-hidden style={{ ...t("label.md"), color: color.fg.muted }}>
            {" *"}
          </Text>
        )}
      </View>
      {/* The visible box holds the input and its icons, so focus and error styling cover all of them. */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: tokens.space.xs,
          height: tokens.controlSize.md,
          // Focus thickens the one stroke to 2px; padding shrinks by the same 1px so nothing moves.
          paddingHorizontal: tokens.space.sm - (focused ? 1 : 0),
          borderRadius: tokens.radius.md,
          borderWidth: focused ? tokens.borderWidth.focus : tokens.borderWidth.default,
          borderColor: p.isDisabled
            ? color.border.default
            : isInvalid
              ? color.border.danger
              : focused
                ? color.border.focus
                : color.border.control,
          // Grey at rest, the surface colour while focused.
          backgroundColor: p.isDisabled ? color.bg.neutral : focused ? color.bg.surface : color.bg.field,
        }}
      >
        {Start && (
          <View aria-hidden importantForAccessibility="no-hide-descendants">
            <Start size={tokens.iconSize.sm} color={iconColor} />
          </View>
        )}
        <TextInput
          accessibilityLabel={p.label}
          aria-labelledby={`${id}-label`}
          {...(hint && { accessibilityHint: hint })}
          accessibilityState={{ disabled: p.isDisabled }}
          editable={!p.isDisabled && !p.isReadOnly}
          secureTextEntry={p.type === "password"}
          keyboardType={keyboard[p.type] ?? "default"}
          autoCapitalize={p.type === "text" ? "sentences" : "none"}
          {...(p.placeholder !== undefined && { placeholder: p.placeholder })}
          {...(p.defaultValue !== undefined && { defaultValue: p.defaultValue })}
          placeholderTextColor={color.fg.subtle}
          onChangeText={props.onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            ...t("body.md"),
            flex: 1,
            height: "100%",
            padding: 0,
            color: p.isDisabled ? color.fg.disabled : color.fg.default,
          }}
        />
        {End && (
          <View aria-hidden importantForAccessibility="no-hide-descendants">
            <End size={tokens.iconSize.sm} color={iconColor} />
          </View>
        )}
        {Action && p.endAction && (
          <Pressable
            testID="dna:TextField.endAction"
            role="button"
            accessibilityLabel={p.endAction.label}
            accessibilityState={{ disabled: p.isDisabled }}
            disabled={p.isDisabled}
            onPress={props.onEndAction}
            hitSlop={tokens.space.xs}
            style={({ pressed }) => ({
              width: tokens.controlSize.sm,
              height: tokens.controlSize.sm,
              marginEnd: -tokens.space["2xs"],
              alignItems: "center",
              justifyContent: "center",
              borderRadius: tokens.radius.sm,
              backgroundColor: pressed ? color.bg.neutral : "transparent",
            })}
          >
            <Action size={tokens.iconSize.sm} color={iconColor} />
          </Pressable>
        )}
      </View>
      {p.message ? (
        <MessageLine message={p.message} />
      ) : (
        p.description !== undefined && <Text style={{ ...t("body.sm"), color: color.fg.muted }}>{p.description}</Text>
      )}
    </View>
  )
}
