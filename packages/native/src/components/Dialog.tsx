import { DialogContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { use, type ReactNode } from "react"
import { BlurView } from "expo-blur"
import { Animated, Modal, Pressable, StyleSheet, Text, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { DialogActionContext, DialogStateContext } from "../lib/dialog.ts"
import { useEnter } from "../lib/motion.ts"
import { useTheme } from "../theme.tsx"

export type DialogProps = InputPropsOf<typeof DialogContract> & {
  children?: ReactNode
  /** Buttons at the bottom, primary last. Each closes the dialog after its own handler runs. */
  actions?: ReactNode
  onClose?: () => void
  /** Controlled open state, for dialogs not opened by a DialogTrigger. */
  isOpen?: boolean
}

export function Dialog(props: DialogProps) {
  const p = parseProps(DialogContract, props)
  const { tokens, color, mode } = useTheme()
  const trigger = use(DialogStateContext)
  const isOpen = props.isOpen ?? trigger?.isOpen ?? false
  const enter = useEnter(isOpen)
  const close = () => {
    trigger?.close()
    props.onClose?.()
  }
  const dismiss = () => p.isDismissable && close()
  const t = (name: "heading.md" | "body.md") => {
    const s = tokens.text[name]
    return { ...s, fontWeight: s.fontWeight as "400" }
  }

  return (
    <Modal testID="dna:DialogModal" visible={isOpen} transparent animationType="fade" onRequestClose={dismiss} statusBarTranslucent>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: tokens.space.lg }}>
        {/* The overlay preset: blur the page behind, then dim it lightly. */}
        <BlurView
          testID="dna:DialogBackdrop"
          // expo-blur takes an intensity (0-100) rather than a radius; this maps blur.overlay onto it.
          intensity={Math.min(100, tokens.blur.overlay * 4)}
          tint={mode === "dark" ? "dark" : "light"}
          style={StyleSheet.absoluteFill}
        />
        <Pressable
          accessibilityLabel="Close dialog"
          accessible={p.isDismissable}
          onPress={dismiss}
          style={[StyleSheet.absoluteFill, { backgroundColor: color.overlay.scrim }]}
        />
        <Animated.View
          testID="dna:Dialog"
          aria-modal
          accessibilityViewIsModal
          style={{
            width: "100%",
            maxWidth: tokens.dialogSize[p.size],
            gap: tokens.space.md,
            padding: tokens.space.xl,
            borderRadius: tokens.radius.xl,
            backgroundColor: color.bg.raised,
            boxShadow: tokens.shadow.overlay,
            ...enter,
          }}
        >
          <View style={{ gap: tokens.space["2xs"] }}>
            <Text role="heading" style={{ ...t("heading.md"), color: color.fg.default }}>
              {p.title}
            </Text>
            {p.description && <Text style={{ ...t("body.md"), color: color.fg.muted }}>{p.description}</Text>}
          </View>
          <EnclosedContext value>{props.children}</EnclosedContext>
          {props.actions && (
            <DialogActionContext value={close}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: tokens.space.sm }}>
                <EnclosedContext value>{props.actions}</EnclosedContext>
              </View>
            </DialogActionContext>
          )}
        </Animated.View>
      </View>
    </Modal>
  )
}
