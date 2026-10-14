import { CheckboxContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Pressable, Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { MessageLine, spokenMessage } from "../lib/field-message.tsx"
import { ICONS } from "./Icon.tsx"
import { Hug } from "../lib/hug.tsx"

export type CheckboxProps = InputPropsOf<typeof CheckboxContract> & { onChange?: (selected: boolean) => void }

export function Checkbox(props: CheckboxProps) {
  const p = parseProps(CheckboxContract, props)
  const { tokens, color } = useTheme()
  const [selected, setSelected] = useState(p.defaultSelected)
  const isInvalid = p.message?.tone === "error"
  const checked = selected || p.isIndeterminate
  const Mark = p.isIndeterminate ? ICONS.minus : selected ? ICONS.check : null
  const label = tokens.text["label.md"]
  const help = tokens.text["body.sm"]
  const box = tokens.iconSize.lg
  const indent = { paddingLeft: box + tokens.space.xs }

  // The same states as the web's check-control: a stroked box when unchecked, success green when checked.
  const boxStyle = (pressed: boolean, hovered: boolean) => {
    if (p.isDisabled) return { borderColor: color.border.default, backgroundColor: color.bg.neutral }
    // Checked means yes, so it fills success green in every state, as on the web.
    if (checked) return { borderColor: isInvalid ? color.border.danger : color.bg.success, backgroundColor: color.bg.success }
    // A box this small is identified by its edge alone, so it rests at the 3:1 hover stroke and darkens from there.
    const edge = isInvalid ? color.border.danger : pressed || hovered ? color.fg.muted : color.border["control-hover"]
    return { borderColor: edge, backgroundColor: color.bg.field }
  }

  return (
    <View testID="dna:Checkbox" style={{ gap: tokens.space["2xs"] }}>
      <Hug>
        <Pressable
          role="checkbox"
          accessibilityLabel={p.label}
          accessibilityState={{ checked: p.isIndeterminate ? "mixed" : selected, disabled: p.isDisabled }}
          {...((p.description || p.message) && { accessibilityHint: p.message ? spokenMessage(p.message) : p.description })}
          disabled={p.isDisabled}
          onPress={() => {
            const next = !selected
            setSelected(next)
            props.onChange?.(next)
          }}
          style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs }}
        >
          {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
            <>
              <View
                style={{
                  width: box,
                  height: box,
                  borderWidth: tokens.borderWidth.default,
                  borderRadius: tokens.radius.sm,
                  alignItems: "center",
                  justifyContent: "center",
                  ...boxStyle(pressed, !!hovered),
                }}
              >
                {Mark && <Mark size={tokens.iconSize.sm} weight="bold" color={p.isDisabled ? color.fg.disabled : color.fg["on-success"]} />}
              </View>
              <Text style={{ ...label, fontWeight: label.fontWeight as "500", color: p.isDisabled ? color.fg.disabled : color.fg.default }}>
                {p.label}
              </Text>
            </>
          )}
        </Pressable>
      </Hug>
      {p.description && !p.message && <Text style={{ ...help, fontWeight: help.fontWeight as "400", color: color.fg.muted, ...indent }}>{p.description}</Text>}
      {p.message && <MessageLine message={p.message} style={indent} />}
    </View>
  )
}
