import { parseProps, TextFieldContract, type InputPropsOf } from "@dna/contracts"
import { useId, useState } from "react"
import { Text, TextInput, View, type KeyboardTypeOptions } from "react-native"
import { useTheme } from "../theme.tsx"

export type TextFieldProps = InputPropsOf<typeof TextFieldContract> & { onChange?: (value: string) => void }

const keyboard: Record<string, KeyboardTypeOptions> = { email: "email-address", url: "url", tel: "phone-pad" }

export function TextField(props: TextFieldProps) {
  const p = parseProps(TextFieldContract, props)
  const { tokens, color } = useTheme()
  const [focused, setFocused] = useState(false)
  const id = useId()
  const isInvalid = p.errorMessage !== undefined
  const help = p.errorMessage ?? p.description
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
          height: tokens.controlSize.md,
          paddingHorizontal: tokens.space.sm,
          borderRadius: tokens.radius.md,
          borderWidth: focused ? 2 : 1,
          borderColor: focused ? color.border.focus : isInvalid ? color.border.danger : color.border.strong,
          backgroundColor: p.isDisabled ? color.bg.sunken : color.bg.surface,
          color: p.isDisabled ? color.fg.disabled : color.fg.default,
        }}
      />
      {help !== undefined && (
        <Text
          {...(isInvalid && { role: "alert" as const })}
          style={{ ...t("body.sm"), color: isInvalid ? color.fg.danger : color.fg.muted }}
        >
          {help}
        </Text>
      )}
    </View>
  )
}
