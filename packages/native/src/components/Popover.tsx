import { parseProps, PopoverContract, type InputPropsOf } from "@dna/contracts"
import { Children, isValidElement, useState, type ReactNode } from "react"
import { Animated, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native"
import { DialogOpenContext } from "../lib/dialog.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { GhostView } from "../lib/ghost.tsx"
import { useEnter } from "../lib/motion.ts"
import { OverlayBackdrop } from "../lib/overlay.tsx"
import { TooltipContext } from "../lib/tooltip.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"
import { Hug } from "../lib/hug.tsx"

export type PopoverProps = InputPropsOf<typeof PopoverContract> & {
  /** What opens it: a Button, an Avatar, or for context and hover anything on the page. */
  trigger: ReactNode
  /** Content at the top of the panel. */
  children?: ReactNode
  onSelect?: (id: string) => void
  onAction?: (id: string) => void
  onOpenChange?: (open: boolean) => void
}

/**
 * The same panel as @dna/web, as a sheet from the bottom: touch has no pointer to anchor to. press opens it on a
 * tap; context and hover open it on a long press, the touch equivalent of a right-click and of resting the pointer.
 */
export function Popover(props: PopoverProps) {
  const p = parseProps(PopoverContract, props)
  const { tokens, color } = useTheme()
  const [open, setOpenState] = useState(p.defaultOpen)
  const [query, setQuery] = useState("")
  // The action whose submenu fills the sheet, with a Back row; null shows the panel itself.
  const [sub, setSub] = useState<string | null>(null)
  const enter = useEnter(open)
  const setOpen = (next: boolean) => {
    setOpenState(next)
    if (!next) {
      setQuery("")
      setSub(null)
    }
    props.onOpenChange?.(next)
  }
  const t = (name: "label.sm" | "body.md") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  const Check = ICONS.check
  const Chevron = ICONS["chevron-right"]
  const Back = ICONS["chevron-left"]
  const openSub = sub ? p.actions?.find((a) => a.id === sub && a.items) : undefined
  const Glass = ICONS.search
  const shown = (p.options ?? []).filter((o) => o.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  const [child] = Children.toArray(props.trigger)
  if (!child) throw new Error("<Popover> needs a trigger")

  const row = (pressed: boolean, selected = false) => ({
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: tokens.space.xs,
    minHeight: tokens.controlSize.lg,
    paddingHorizontal: tokens.space.md,
    marginHorizontal: tokens.space.xs,
    borderRadius: tokens.radius.md,
    backgroundColor: pressed ? color.bg["neutral-hover"] : selected ? color.bg.neutral : "transparent",
  })

  // A Button opens it through its own press (press) or long press (context, hover), and a loading ghost is drawn as is;
  // anything else is wrapped so it can open it too.
  const show = () => setOpen(true)
  const bare = isValidElement(child) && (child.type === Button || child.type === GhostView)
  const hint = p.openOn === "hover" ? p.label : `Long press for ${p.label.toLocaleLowerCase()}`
  const trigger =
    p.openOn === "press" ? (
      <DialogOpenContext value={show}>
        {bare ? child : (
          <Hug>
            <Pressable role="button" accessibilityLabel={p.label} onPress={show}>
              {child}
            </Pressable>
          </Hug>
        )}
      </DialogOpenContext>
    ) : (
      <TooltipContext value={{ hint, show }}>
        {bare ? child : (
          <Pressable accessibilityHint={hint} onLongPress={show}>
            {child}
          </Pressable>
        )}
      </TooltipContext>
    )

  return (
    <View testID="dna:Popover">
      {trigger}
      <Modal testID="dna:PopoverSheet" visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          <OverlayBackdrop testID="dna:PopoverBackdrop" label="Close" onDismiss={() => setOpen(false)} />
          <Animated.View
            testID="dna:PopoverPanel"
            aria-modal
            accessibilityViewIsModal
            role="dialog"
            accessibilityLabel={p.label}
            style={{
              maxHeight: "80%",
              paddingBottom: tokens.space.md,
              borderTopLeftRadius: tokens.radius.xl,
              borderTopRightRadius: tokens.radius.xl,
              backgroundColor: color.bg.raised,
              boxShadow: tokens.shadow.overlay,
              ...enter,
            }}
          >
            <EnclosedContext value>
              {openSub ? (
                <View style={{ paddingVertical: tokens.space.xs, gap: tokens.space["3xs"] }}>
                  <Pressable role="button" accessibilityLabel={`Back from ${openSub.label}`} onPress={() => setSub(null)} style={({ pressed }) => row(pressed)}>
                    <Back size={tokens.iconSize.md} color={color.fg.muted} />
                    <Text role="heading" style={{ ...t("body.md"), flex: 1, color: color.fg.muted }}>{openSub.label}</Text>
                  </Pressable>
                  {openSub.items!.map((x) => {
                    const Glyph = x.icon ? ICONS[x.icon] : null
                    const fg = x.isDisabled ? color.fg.disabled : color.fg.default
                    return (
                      <Pressable
                        key={x.id}
                        role="menuitem"
                        accessibilityLabel={x.label}
                        accessibilityState={{ disabled: x.isDisabled }}
                        disabled={x.isDisabled}
                        onPress={() => {
                          setOpen(false)
                          props.onAction?.(x.id)
                        }}
                        style={({ pressed }) => row(pressed)}
                      >
                        {Glyph && <Glyph size={tokens.iconSize.md} color={fg} />}
                        <Text style={{ ...t("body.md"), flex: 1, color: fg }}>{x.label}</Text>
                      </Pressable>
                    )
                  })}
                </View>
              ) : (
                <>
              {props.children && <View style={{ gap: tokens.space.xs, padding: tokens.space.lg }}>{props.children}</View>}
              {p.search && (
                <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs, height: tokens.controlSize.lg, paddingHorizontal: tokens.space.lg, borderBottomWidth: tokens.borderWidth.default, borderBottomColor: color.border.default }}>
                  <Glass size={tokens.iconSize.md} color={color.fg.muted} />
                  <TextInput
                    role="searchbox"
                    accessibilityLabel={p.search.placeholder}
                    placeholder={p.search.placeholder}
                    placeholderTextColor={color.fg.muted}
                    value={query}
                    onChangeText={setQuery}
                    style={{ ...t("body.md"), flex: 1, color: color.fg.default, padding: 0 }}
                  />
                </View>
              )}
              <ScrollView contentContainerStyle={{ paddingVertical: tokens.space.xs, gap: tokens.space["3xs"] }}>
                {p.options && shown.length === 0 && <Text style={{ ...t("body.md"), color: color.fg.muted, paddingHorizontal: tokens.space.lg, paddingVertical: tokens.space.xs }}>{p.emptyLabel}</Text>}
                {shown.map((o) => {
                  const Glyph = o.icon ? ICONS[o.icon] : null
                  const selected = o.id === p.selected
                  const fg = o.isDisabled ? color.fg.disabled : color.fg.default
                  return (
                    <Pressable
                      key={o.id}
                      role="menuitem"
                      accessibilityLabel={o.description ? `${o.label}, ${o.description}` : o.label}
                      accessibilityState={{ checked: selected, disabled: o.isDisabled }}
                      disabled={o.isDisabled}
                      onPress={() => {
                        setOpen(false)
                        props.onSelect?.(o.id)
                      }}
                      style={({ pressed }) => row(pressed, selected)}
                    >
                      {Glyph && <Glyph size={tokens.iconSize.md} color={color.fg.muted} />}
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={{ ...t("body.md"), color: fg }}>{o.label}</Text>
                        {o.description && <Text numberOfLines={1} style={{ ...t("label.sm"), color: color.fg.muted }}>{o.description}</Text>}
                      </View>
                      {selected && <Check size={tokens.iconSize.md} color={fg} />}
                    </Pressable>
                  )
                })}
              </ScrollView>
              {p.actions && p.actions.length > 0 && (
                <>
                  {(p.options || props.children) && <View style={{ height: tokens.borderWidth.default, backgroundColor: color.border.default }} />}
                  <View style={{ paddingTop: tokens.space.xs, gap: tokens.space["3xs"] }}>
                    {p.actions.map((a) => {
                      const Glyph = a.icon ? ICONS[a.icon] : null
                      const fg = a.isDisabled ? color.fg.disabled : a.variant === "danger" ? color.fg.danger : color.fg.default
                      return (
                        <Pressable
                          key={a.id}
                          role="menuitem"
                          accessibilityLabel={a.label}
                          accessibilityState={{ disabled: a.isDisabled }}
                          disabled={a.isDisabled}
                          {...(a.items && { accessibilityHint: "Opens a submenu" })}
                          onPress={() => {
                            if (a.items) return setSub(a.id)
                            setOpen(false)
                            props.onAction?.(a.id)
                          }}
                          style={({ pressed }) => row(pressed)}
                        >
                          {Glyph && <Glyph size={tokens.iconSize.md} color={fg} />}
                          <Text style={{ ...t("body.md"), flex: 1, color: fg }}>{a.label}</Text>
                          {a.items && <Chevron size={tokens.iconSize.sm} color={color.fg.muted} />}
                        </Pressable>
                      )
                    })}
                  </View>
                </>
              )}
                </>
              )}
            </EnclosedContext>
          </Animated.View>
        </View>
      </Modal>
    </View>
  )
}
