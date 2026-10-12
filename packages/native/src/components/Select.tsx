import { parseProps, SelectContract, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Animated, Modal, Pressable, ScrollView, Text, View } from "react-native"
import { useEnter } from "../lib/motion.ts"
import { OverlayBackdrop } from "../lib/overlay.tsx"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"
import { toneMark } from "../lib/tone.ts"

export type SelectProps = InputPropsOf<typeof SelectContract> & { onChange?: (value: string) => void }

/** On native the list opens as a sheet from the bottom, on the overlay preset, like every modal surface. */
export function Select(props: SelectProps) {
  const p = parseProps(SelectContract, props)
  const { tokens, color } = useTheme()
  const [value, setValue] = useState(p.defaultValue)
  const [open, setOpen] = useState(false)
  const enter = useEnter(open)
  const isInvalid = p.errorMessage !== undefined
  const selected = p.options.find((o) => o.value === value)
  const toned = p.options.some((o) => o.tone)
  const Chevron = ICONS["chevron-down"]
  const Check = ICONS.check
  const t = (name: "label.md" | "body.md" | "body.sm" | "heading.sm") => {
    const s = tokens.text[name]
    return { ...s, fontWeight: s.fontWeight as "400" }
  }
  const valueText = p.size === "sm" ? t("label.md") : t("body.md")
  const help = p.errorMessage ?? p.description

  return (
    <View testID="dna:Select" style={{ gap: tokens.space["2xs"], minWidth: 0 }}>
      {!p.hideLabel && <Text style={{ ...t("label.md"), color: color.fg.default }}>{p.label}</Text>}
      <Pressable
        role="button"
        accessibilityLabel={`${p.label}, ${selected?.label ?? p.placeholder}`}
        accessibilityState={{ disabled: p.isDisabled, expanded: open }}
        {...(help && { accessibilityHint: help })}
        disabled={p.isDisabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: tokens.space.xs,
          alignSelf: p.hideLabel ? "flex-start" : "stretch",
          height: tokens.controlSize[p.size],
          paddingHorizontal: tokens.space.sm,
          borderRadius: tokens.radius.md,
          borderWidth: 1,
          borderColor: p.isDisabled
            ? color.border.default
            : isInvalid
              ? color.border.danger
              : pressed
                ? color.border["control-hover"]
                : color.border.control,
          backgroundColor: p.isDisabled ? color.bg.sunken : color.bg.surface,
        })}
      >
        {selected?.tone && <Dot color={toneMark(color, selected.tone)} size={tokens.space.xs} />}
        <Text
          numberOfLines={1}
          style={{
            ...valueText,
            flexShrink: 1,
            ...(!p.hideLabel && { flex: 1 }),
            color: p.isDisabled ? color.fg.disabled : selected ? color.fg.default : color.fg.subtle,
          }}
        >
          {selected?.label ?? p.placeholder}
        </Text>
        <Chevron size={tokens.iconSize.sm} color={p.isDisabled ? color.fg.disabled : color.fg.muted} />
      </Pressable>
      {help !== undefined && (
        <Text
          {...(isInvalid && { role: "alert" as const })}
          style={{ ...t("body.sm"), color: isInvalid ? color.fg.danger : color.fg.muted }}
        >
          {help}
        </Text>
      )}
      <Modal testID="dna:SelectSheet" visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          <OverlayBackdrop testID="dna:SelectBackdrop" label="Close" onDismiss={() => setOpen(false)} />
          <Animated.View
            aria-modal
            accessibilityViewIsModal
            style={{
              maxHeight: "70%",
              paddingVertical: tokens.space.md,
              borderTopLeftRadius: tokens.radius.xl,
              borderTopRightRadius: tokens.radius.xl,
              backgroundColor: color.bg.raised,
              boxShadow: tokens.shadow.overlay,
              ...enter,
            }}
          >
            <Text role="heading" style={{ ...t("heading.sm"), color: color.fg.default, paddingHorizontal: tokens.space.lg, paddingBottom: tokens.space.xs }}>
              {p.label}
            </Text>
            <ScrollView>
              {p.options.map((o) => {
                const isSelected = o.value === value
                return (
                  <Pressable
                    key={o.value}
                    role="radio"
                    accessibilityLabel={o.label}
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => {
                      setValue(o.value)
                      setOpen(false)
                      if (!isSelected) props.onChange?.(o.value)
                    }}
                    style={({ pressed }) => ({
                      flexDirection: "row",
                      alignItems: "center",
                      gap: tokens.space.xs,
                      minHeight: tokens.controlSize.lg,
                      paddingHorizontal: tokens.space.lg,
                      // neutral-hover: in dark themes bg.neutral equals the sheet's bg.raised.
                      backgroundColor: pressed ? color.bg["neutral-hover"] : "transparent",
                    })}
                  >
                    {toned && (o.tone ? <Dot color={toneMark(color, o.tone)} size={tokens.space.xs} /> : <View style={{ width: tokens.space.xs }} />)}
                    <Text style={{ ...t("body.md"), flex: 1, color: color.fg.default }}>{o.label}</Text>
                    {isSelected && <Check size={tokens.iconSize.md} color={color.fg.default} />}
                  </Pressable>
                )
              })}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  )
}

/** The tone dot is decorative here: the option's label carries the meaning. */
function Dot({ color, size }: { color: string; size: number }) {
  return <View aria-hidden style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
}
