import { parseProps, RadioGroupContract, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Pressable, Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { MessageLine } from "../lib/field-message.tsx"
import { Hug } from "../lib/hug.tsx"

export type RadioGroupProps = InputPropsOf<typeof RadioGroupContract> & { onChange?: (value: string) => void }

export function RadioGroup(props: RadioGroupProps) {
  const p = parseProps(RadioGroupContract, props)
  const { tokens, color } = useTheme()
  const [value, setValue] = useState(p.defaultValue)
  const isInvalid = p.message?.tone === "error"
  const t = (name: "label.md" | "body.sm") => {
    const s = tokens.text[name]
    return { ...s, fontWeight: s.fontWeight as "400" }
  }
  const ring = tokens.iconSize.lg
  const indent = { paddingLeft: ring + tokens.space.xs }

  return (
    <View testID="dna:RadioGroup" role="radiogroup" accessibilityLabel={p.label} style={{ gap: tokens.space.xs }}>
      <Text style={{ ...t("label.md"), color: color.fg.default }}>{p.label}</Text>
      {p.description && !p.message && <Text style={{ ...t("body.sm"), color: color.fg.muted }}>{p.description}</Text>}
      <View
        style={
          p.orientation === "horizontal"
            ? { flexDirection: "row", flexWrap: "wrap", gap: tokens.space.lg }
            : { gap: tokens.space.sm }
        }
      >
        {p.options.map((o) => {
          const disabled = p.isDisabled || o.isDisabled
          const selected = value === o.value
          return (
            <View key={o.value} style={{ gap: tokens.space["2xs"] }}>
              <Hug>
                <Pressable
                  role="radio"
                  accessibilityLabel={o.label}
                  accessibilityState={{ checked: selected, disabled }}
                  {...(o.description && { accessibilityHint: o.description })}
                  disabled={disabled}
                  onPress={() => {
                    if (selected) return
                    setValue(o.value)
                    props.onChange?.(o.value)
                  }}
                  style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs }}
                >
                  {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
                    <>
                      {/* Round on purpose, and the same states as Checkbox: stroked when off, the darkest fill when on. */}
                      <View
                        style={{
                          width: ring,
                          height: ring,
                          borderRadius: ring / 2,
                          borderWidth: tokens.borderWidth.default,
                          alignItems: "center",
                          justifyContent: "center",
                          ...(disabled
                            ? { borderColor: color.border.default, backgroundColor: color.bg.neutral }
                            : selected
                              ? { borderColor: color.bg["accent-focus"], backgroundColor: color.bg["accent-focus"] }
                              : {
                                  borderColor: isInvalid
                                    ? color.border.danger
                                    : pressed || hovered
                                      ? color.border["control-hover"]
                                      : color.border.control,
                                  backgroundColor: color.bg.surface,
                                }),
                        }}
                      >
                        {selected && (
                          <View
                            style={{
                              width: tokens.space.xs,
                              height: tokens.space.xs,
                              borderRadius: tokens.space.xs / 2,
                              backgroundColor: disabled ? color.fg.disabled : color.fg["on-accent"],
                            }}
                          />
                        )}
                      </View>
                      <Text style={{ ...t("label.md"), color: disabled ? color.fg.disabled : color.fg.default }}>{o.label}</Text>
                    </>
                  )}
                </Pressable>
              </Hug>
              {o.description && <Text style={{ ...t("body.sm"), color: color.fg.muted, ...indent }}>{o.description}</Text>}
            </View>
          )
        })}
      </View>
      {p.message && <MessageLine message={p.message} />}
    </View>
  )
}
