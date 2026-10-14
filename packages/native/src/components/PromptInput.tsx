import { parseProps, PromptInputContract, type InputPropsOf } from "@dna/contracts"
import { useState, type ReactNode } from "react"
import { Text, TextInput, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"
import { LineIcons } from "./Icon.tsx"

export type PromptInputProps = InputPropsOf<typeof PromptInputContract> & {
  attachments?: ReactNode
  tools?: ReactNode
  onSubmit?: (text: string) => void
  onStop?: () => void
  onChange?: (text: string) => void
  onAttach?: () => void
}

/**
 * The composer, as on @dna/web: a field that grows to maxRows lines, then a toolbar with tools, Attach and Send
 * (Stop while the agent answers). On a phone the return key breaks the line, so Send is the only way to send.
 */
export function PromptInput(props: PromptInputProps) {
  const p = parseProps(PromptInputContract, props)
  const { tokens, color } = useTheme()
  const [value, setValue] = useState(p.defaultValue ?? "")
  const [focused, setFocused] = useState(false)
  const empty = value.trim() === ""
  const body = { ...tokens.text["body.md"], fontWeight: tokens.text["body.md"].fontWeight as "400" }
  const hint = tokens.text["body.sm"]
  const inset = focused ? 1 : 0
  const change = (text: string) => {
    setValue(text)
    props.onChange?.(text)
  }
  const submit = () => {
    if (empty || p.isStreaming || p.isDisabled) return
    props.onSubmit?.(value.trim())
    change("")
  }
  return (
    <View testID="dna:PromptInput" style={{ gap: tokens.space["2xs"], minWidth: 0 }}>
      {/* The halo, as on @dna/web: an outer ring on the canvas colour around the composer's own light stroke and lift. */}
      <View
        style={{
          padding: tokens.haloSize.gap,
          borderRadius: tokens.radius.md + tokens.haloSize.gap,
          borderWidth: tokens.borderWidth.default,
          borderColor: color.border.default,
          backgroundColor: color.bg.canvas,
        }}
      >
        <View
          style={{
            gap: tokens.space["2xs"],
            padding: tokens.space["2xs"] - inset,
            borderRadius: tokens.radius.md,
            borderWidth: focused ? tokens.borderWidth.focus : tokens.borderWidth.default,
            borderColor: p.isDisabled ? color.border.default : focused ? color.border.focus : color.border.default,
            backgroundColor: p.isDisabled ? color.bg.sunken : color.bg.surface,
            boxShadow: tokens.shadow.halo,
          }}
        >
          {props.attachments && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: tokens.space.xs, padding: tokens.space["2xs"] }}>{props.attachments}</View>}
          <TextInput
            multiline
            accessibilityLabel={p.label}
            value={value}
            onChangeText={change}
            editable={!p.isDisabled}
            placeholder={p.placeholder}
            placeholderTextColor={color.fg.subtle}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            textAlignVertical="top"
            style={{
              ...body,
              maxHeight: p.maxRows * body.lineHeight + tokens.space.xs * 2,
              paddingHorizontal: tokens.space.xs,
              paddingVertical: tokens.space.xs,
              color: p.isDisabled ? color.fg.disabled : color.fg.default,
            }}
          />
          <EnclosedContext value>
            <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"] }}>
              {props.tools && <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"], flexShrink: 1 }}>{props.tools}</View>}
              <View style={{ flex: 1 }} />
              {p.allowAttachments && (
                <LineIcons>
                  <Button label="Attach files" iconStart="paperclip" hideLabel variant="tertiary" size="sm" isDisabled={p.isDisabled} onPress={() => props.onAttach?.()} />
                </LineIcons>
              )}
              {p.isStreaming ? (
                <Button label="Stop" iconStart="stop" hideLabel size="sm" isDisabled={p.isDisabled} onPress={() => props.onStop?.()} />
              ) : (
                <Button label="Send" iconStart="send" hideLabel variant="primary" size="sm" isDisabled={p.isDisabled || empty} onPress={submit} />
              )}
            </View>
          </EnclosedContext>
        </View>
      </View>
      {p.hint && <Text style={{ ...hint, fontWeight: hint.fontWeight as "400", color: color.fg.muted, textAlign: "center" }}>{p.hint}</Text>}
    </View>
  )
}
