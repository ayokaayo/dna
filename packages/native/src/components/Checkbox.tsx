import { CheckboxContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Pressable, Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"

export type CheckboxProps = InputPropsOf<typeof CheckboxContract> & { onChange?: (selected: boolean) => void }

export function Checkbox(props: CheckboxProps) {
  const p = parseProps(CheckboxContract, props)
  const { tokens, color } = useTheme()
  const [selected, setSelected] = useState(p.defaultSelected)
  const isInvalid = p.errorMessage !== undefined
  const checked = selected || p.isIndeterminate
  const Mark = p.isIndeterminate ? ICONS.minus : selected ? ICONS.check : null
  const label = tokens.text["label.md"]
  const help = tokens.text["body.sm"]
  const box = tokens.iconSize.lg
  const indent = { paddingLeft: box + tokens.space.xs }

  // The same states as the web's check-control: a stroked box when unchecked, filled like the primary button when checked.
  const boxStyle = (pressed: boolean, hovered: boolean) => {
    if (p.isDisabled) return { borderColor: color.border.default, backgroundColor: color.bg.neutral }
    if (checked) {
      const bg = pressed ? color.bg["accent-active"] : hovered ? color.bg["accent-hover"] : color.bg.accent
      return { borderColor: isInvalid ? color.border.danger : pressed || hovered ? bg : color.border.accent, backgroundColor: bg }
    }
    const edge = isInvalid ? color.border.danger : pressed || hovered ? color.border["control-hover"] : color.border.control
    return { borderColor: edge, backgroundColor: color.bg.surface }
  }

  return (
    <View testID="dna:Checkbox" style={{ gap: tokens.space["2xs"] }}>
      <Pressable
        role="checkbox"
        accessibilityLabel={p.label}
        accessibilityState={{ checked: p.isIndeterminate ? "mixed" : selected, disabled: p.isDisabled }}
        {...((p.description || isInvalid) && { accessibilityHint: isInvalid ? p.errorMessage : p.description })}
        disabled={p.isDisabled}
        onPress={() => {
          const next = !selected
          setSelected(next)
          props.onChange?.(next)
        }}
        style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs, alignSelf: "flex-start" }}
      >
        {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
          <>
            <View
              style={{
                width: box,
                height: box,
                borderWidth: 1,
                borderRadius: tokens.radius.sm,
                alignItems: "center",
                justifyContent: "center",
                ...boxStyle(pressed, !!hovered),
              }}
            >
              {Mark && <Mark size={tokens.iconSize.sm} weight="bold" color={p.isDisabled ? color.fg.disabled : color.fg["on-accent"]} />}
            </View>
            <Text style={{ ...label, fontWeight: label.fontWeight as "500", color: p.isDisabled ? color.fg.disabled : color.fg.default }}>
              {p.label}
            </Text>
          </>
        )}
      </Pressable>
      {p.description && !isInvalid && <Text style={{ ...help, fontWeight: help.fontWeight as "400", color: color.fg.muted, ...indent }}>{p.description}</Text>}
      {isInvalid && <Text style={{ ...help, fontWeight: help.fontWeight as "400", color: color.fg.danger, ...indent }}>{p.errorMessage}</Text>}
    </View>
  )
}
