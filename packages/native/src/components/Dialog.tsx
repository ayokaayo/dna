import { DialogContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { use, type ReactNode } from "react"
import { Animated, Modal, Pressable, Text, View } from "react-native"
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
  const { tokens, color } = useTheme()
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
        <Pressable
          accessibilityLabel="Close dialog"
          accessible={p.isDismissable}
          onPress={dismiss}
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: color.overlay.scrim }}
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
