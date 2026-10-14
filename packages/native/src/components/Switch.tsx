import { parseProps, SwitchContract, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Pressable, Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { Hug } from "../lib/hug.tsx"

export type SwitchProps = InputPropsOf<typeof SwitchContract> & { onChange?: (selected: boolean) => void }

export function Switch(props: SwitchProps) {
  const p = parseProps(SwitchContract, props)
  const { tokens, color } = useTheme()
  const [on, setOn] = useState(p.defaultSelected)
  const t = (name: "label.md" | "body.sm") => {
    const s = tokens.text[name]
    return { ...s, fontWeight: s.fontWeight as "400" }
  }
  const lg = tokens.iconSize.lg
  const thumb = tokens.iconSize.sm

  return (
    <View testID="dna:Switch" style={{ gap: tokens.space["2xs"] }}>
      <Hug>
        <Pressable
          role="switch"
          accessibilityLabel={p.label}
          accessibilityState={{ checked: on, disabled: p.isDisabled }}
          {...(p.description && { accessibilityHint: p.description })}
          disabled={p.isDisabled}
          onPress={() => {
            setOn(!on)
            props.onChange?.(!on)
          }}
          style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs }}
        >
          {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => {
            const active = pressed || !!hovered
            // Same states as the web: a stroked track with a grey thumb when off, success green when on.
            const track = p.isDisabled
              ? { borderColor: color.border.default, backgroundColor: color.bg.neutral }
              : on
                ? { borderColor: color.bg.success, backgroundColor: color.bg.success }
                : { borderColor: active ? color.border["control-hover"] : color.border.control, backgroundColor: color.bg.surface }
            const knob = p.isDisabled ? color.fg.disabled : on ? color.fg["on-success"] : active ? color.border["control-hover"] : color.border.control
            return (
              <>
                <View
                  style={{
                    width: lg * 2,
                    height: lg,
                    padding: tokens.space["3xs"],
                    borderWidth: tokens.borderWidth.default,
                    // Always a pill: the deliberate round exception for switches, like Avatar and Radio.
                    borderRadius: lg / 2,
                    flexDirection: "row",
                    alignItems: "center",
                    ...track,
                  }}
                >
                  <View style={{ width: thumb, height: thumb, borderRadius: thumb / 2, marginStart: on ? lg : 0, backgroundColor: knob }} />
                </View>
                <Text style={{ ...t("label.md"), color: p.isDisabled ? color.fg.disabled : color.fg.default }}>{p.label}</Text>
              </>
            )
          }}
        </Pressable>
      </Hug>
      {p.description && (
        <Text style={{ ...t("body.sm"), color: color.fg.muted, paddingLeft: lg * 2 + tokens.space.xs }}>{p.description}</Text>
      )}
    </View>
  )
}
