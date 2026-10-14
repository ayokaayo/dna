import { parseProps, TextAreaContract, type InputPropsOf } from "@dna/contracts"
import { useId, useState } from "react"
import { Text, TextInput, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { MessageLine, spokenMessage } from "../lib/field-message.tsx"

export type TextAreaProps = InputPropsOf<typeof TextAreaContract> & { onChange?: (value: string) => void }

export function TextArea(props: TextAreaProps) {
  const p = parseProps(TextAreaContract, props)
  const { tokens, color } = useTheme()
  const [focused, setFocused] = useState(false)
  const [length, setLength] = useState(p.defaultValue?.length ?? 0)
  const id = useId()
  const isInvalid = p.message?.tone === "error"
  const help = p.message ? spokenMessage(p.message) : p.description
  const hint = [p.isRequired ? "Required" : undefined, help].filter(Boolean).join(". ")
  const t = (name: "label.md" | "body.md" | "body.sm") => {
    const s = tokens.text[name]
    return { ...s, fontWeight: s.fontWeight as "400" }
  }
  const body = t("body.md")
  // Focus thickens the one stroke to 2px; padding shrinks by the same 1px so nothing moves, as in TextField.
  const inset = focused ? 1 : 0

  return (
    <View testID="dna:TextArea" style={{ gap: tokens.space["2xs"], minWidth: 0 }}>
      <View style={{ flexDirection: "row" }}>
        <Text nativeID={`${id}-label`} style={{ ...t("label.md"), color: color.fg.default }}>
          {p.label}
        </Text>
        {p.isRequired && (
          <Text aria-hidden style={{ ...t("label.md"), color: color.fg.muted }}>
            {" *"}
          </Text>
        )}
      </View>
      <TextInput
        multiline
        textAlignVertical="top"
        accessibilityLabel={p.label}
        aria-labelledby={`${id}-label`}
        {...(hint && { accessibilityHint: hint })}
        accessibilityState={{ disabled: p.isDisabled }}
        editable={!p.isDisabled && !p.isReadOnly}
        {...(p.placeholder !== undefined && { placeholder: p.placeholder })}
        {...(p.defaultValue !== undefined && { defaultValue: p.defaultValue })}
        {...(p.maxLength !== undefined && { maxLength: p.maxLength })}
        placeholderTextColor={color.fg.subtle}
        onChangeText={(value) => {
          setLength(value.length)
          props.onChange?.(value)
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          ...body,
          minHeight: p.rows * body.lineHeight + tokens.space.xs * 2,
          paddingHorizontal: tokens.space.sm - inset,
          paddingVertical: tokens.space.xs - inset,
          borderRadius: tokens.radius.md,
          borderWidth: focused ? tokens.borderWidth.focus : tokens.borderWidth.default,
          borderColor: p.isDisabled
            ? color.border.default
            : isInvalid
              ? color.border.danger
              : focused
                ? color.border.focus
                : color.border.control,
          backgroundColor: p.isDisabled ? color.bg.neutral : focused ? color.bg.surface : color.bg.field,
          color: p.isDisabled ? color.fg.disabled : color.fg.default,
        }}
      />
      {(help !== undefined || p.maxLength !== undefined) && (
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: tokens.space.sm }}>
          {p.message ? (
            <MessageLine message={p.message} />
          ) : (
            <Text style={{ ...t("body.sm"), flexShrink: 1, color: color.fg.muted }}>{p.description ?? ""}</Text>
          )}
          {p.maxLength !== undefined && (
            <Text aria-hidden style={{ ...t("body.sm"), color: color.fg.muted, fontVariant: ["tabular-nums"] }}>
              {`${length}/${p.maxLength}`}
            </Text>
          )}
        </View>
      )}
    </View>
  )
}
