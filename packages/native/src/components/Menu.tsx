import { MenuContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Animated, Modal, Pressable, ScrollView, Text, View } from "react-native"
import { DialogActionContext } from "../lib/dialog.ts"
import { useEnter } from "../lib/motion.ts"
import { OverlayBackdrop } from "../lib/overlay.tsx"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"
import { Hug } from "../lib/hug.tsx"

export type MenuProps = InputPropsOf<typeof MenuContract> & { onAction?: (id: string) => void }

/** The trigger is a Button; the actions open as a sheet from the bottom on the overlay preset, like Select. */
export function Menu(props: MenuProps) {
  const p = parseProps(MenuContract, props)
  const { tokens, color } = useTheme()
  const [open, setOpen] = useState(false)
  const enter = useEnter(open)
  const t = (name: "label.sm" | "body.md" | "heading.sm") => {
    const s = tokens.text[name]
    return { ...s, fontWeight: s.fontWeight as "400" }
  }
  return (
    <Hug>
      <View testID="dna:Menu">
        {/* A Menu inside a Dialog's actions must open, not close the dialog. */}
        <DialogActionContext value={null}>
          <Button
            label={p.label}
            variant={p.variant}
            size={p.size}
            hideLabel={p.hideLabel}
            isDisabled={p.isDisabled}
            {...(p.iconStart && { iconStart: p.iconStart })}
            {...(!p.hideLabel && { iconEnd: "chevron-down" as const })}
            onPress={() => setOpen(true)}
          />
        </DialogActionContext>
        <Modal testID="dna:MenuSheet" visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
          <View style={{ flex: 1, justifyContent: "flex-end" }}>
            <OverlayBackdrop testID="dna:MenuBackdrop" label="Close" onDismiss={() => setOpen(false)} />
            <Animated.View
              aria-modal
              accessibilityViewIsModal
              role="menu"
              accessibilityLabel={p.label}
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
              <ScrollView>
                {p.items.map((i) => {
                  const Glyph = i.icon ? ICONS[i.icon] : null
                  const fg = i.isDisabled ? color.fg.disabled : i.variant === "danger" ? color.fg.danger : color.fg.default
                  return (
                    <View key={i.id}>
                      {i.separatorBefore && (
                        <View
                          testID="dna:MenuSeparator"
                          style={{ height: tokens.borderWidth.default, backgroundColor: color.border.default, marginVertical: tokens.space["2xs"] }}
                        />
                      )}
                      <Pressable
                        role="menuitem"
                        accessibilityLabel={i.shortcut ? `${i.label}, ${i.shortcut}` : i.label}
                        accessibilityState={{ disabled: i.isDisabled }}
                        disabled={i.isDisabled}
                        onPress={() => {
                          setOpen(false)
                          props.onAction?.(i.id)
                        }}
                        style={({ pressed }) => ({
                          flexDirection: "row",
                          alignItems: "center",
                          gap: tokens.space.xs,
                          minHeight: tokens.controlSize.lg,
                          paddingHorizontal: tokens.space.lg,
                          backgroundColor: pressed ? color.bg.neutral : "transparent",
                        })}
                      >
                        {Glyph && <Glyph size={tokens.iconSize.md} color={fg} />}
                        <Text style={{ ...t("body.md"), flex: 1, color: fg }}>{i.label}</Text>
                        {i.shortcut && <Text style={{ ...t("label.sm"), color: color.fg.muted }}>{i.shortcut}</Text>}
                      </Pressable>
                    </View>
                  )
                })}
              </ScrollView>
            </Animated.View>
          </View>
        </Modal>
      </View>
    </Hug>
  )
}
