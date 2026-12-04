import { ButtonContract, parseProps, placementIssues, type InputPropsOf } from "@dna/contracts"
import { use } from "react"
import { Animated, Pressable, Text, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { DialogActionContext, DialogOpenContext } from "../lib/dialog.ts"
import { usePressScale } from "../lib/motion.ts"
import { TooltipContext } from "../lib/tooltip.ts"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"
import { SpinnerGlyph } from "./Spinner.tsx"

export type ButtonProps = InputPropsOf<typeof ButtonContract> & { onPress?: () => void }

export function Button(props: ButtonProps) {
  const p = parseProps(ButtonContract, props)
  const misplaced = placementIssues(ButtonContract, props, use(EnclosedContext))
  if (misplaced.length > 0) throw new Error(`<Button> ${misplaced.join(" ")}`)
  const { tokens, color } = useTheme()
  const press = usePressScale()
  const openDialog = use(DialogOpenContext)
  const closeDialog = use(DialogActionContext)
  const tooltip = use(TooltipContext)
  const Start = p.iconStart ? ICONS[p.iconStart] : null
  const End = p.iconEnd && !p.hideLabel ? ICONS[p.iconEnd] : null

  type State = { bg: string; edge: string }
  // Disabled looks the same for every variant: hierarchy means nothing on a control you cannot use.
  const disabled: State = { bg: color.bg.neutral, edge: "transparent" }
  // Each variant's fill and stroke per state, matching the web: solid, outlined, boxless, destructive.
  const states: Record<typeof p.variant, { idle: State; hover: State; pressed: State; disabled: State; fg: string }> = {
    primary: {
      idle: { bg: color.bg.accent, edge: color.border.accent },
      hover: { bg: color.bg["accent-hover"], edge: color.border.accent },
      pressed: { bg: color.bg["accent-active"], edge: color.border.accent },
      disabled,
      fg: color.fg["on-accent"],
    },
    secondary: {
      idle: { bg: color.bg.surface, edge: color.border.control },
      hover: { bg: color.bg.canvas, edge: color.border["control-hover"] },
      pressed: { bg: color.bg.neutral, edge: color.border["control-hover"] },
      disabled,
      fg: color.fg.default,
    },
    tertiary: {
      idle: { bg: "transparent", edge: "transparent" },
      hover: { bg: color.bg.neutral, edge: "transparent" },
      pressed: { bg: color.bg["neutral-hover"], edge: "transparent" },
      disabled,
      fg: color.fg.default,
    },
    danger: {
      idle: { bg: color.bg.danger, edge: "transparent" },
      hover: { bg: color.bg["danger-hover"], edge: "transparent" },
      pressed: { bg: color.bg["danger-hover"], edge: "transparent" },
      disabled,
      fg: color.fg["on-danger"],
    },
  }
  const palette = states[p.variant]
  const fg = p.isDisabled ? color.fg.disabled : palette.fg
  const height = tokens.controlSize[p.size]
  const label = tokens.text["label.md"]
  const glyph = tokens.iconSize[p.size === "lg" ? "md" : "sm"]

  return (
    // A row wrapper makes the button hug its label without pinning alignSelf: in a column it sits at the
    // start as before, and in a row it follows the row's alignItems (a header's centre, a footer's end).
    <View style={{ flexDirection: "row" }}>
      <Animated.View style={press.style}>
        <Pressable
          testID="dna:Button"
          role="button"
          accessibilityLabel={p.label}
          accessibilityState={{ disabled: p.isDisabled, busy: p.isPending }}
          {...(tooltip && { accessibilityHint: tooltip.hint, onLongPress: tooltip.show })}
          disabled={p.isDisabled}
          onPressIn={press.onPressIn}
          onPressOut={press.onPressOut}
          onPress={() => {
            if (p.isPending) return
            props.onPress?.()
            openDialog?.()
            closeDialog?.()
          }}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => {
            const state = p.isDisabled ? palette.disabled : pressed ? palette.pressed : hovered ? palette.hover : palette.idle
            return {
              height,
              minWidth: p.hideLabel ? height : undefined,
              paddingHorizontal: p.hideLabel ? 0 : tokens.space[p.size === "sm" ? "sm" : p.size === "lg" ? "lg" : "md"],
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: tokens.space.xs,
              borderRadius: tokens.radius.md,
              borderWidth: tokens.borderWidth.default,
              borderColor: state.edge,
              backgroundColor: state.bg,
            }
          }}
        >
          {p.isPending ? <SpinnerGlyph size={glyph} color={fg} /> : Start && <Start size={glyph} color={fg} />}
          {!p.hideLabel && <Text style={{ ...label, fontWeight: label.fontWeight as "500", color: fg }}>{p.label}</Text>}
          {End && <End size={glyph} color={fg} />}
        </Pressable>
      </Animated.View>
    </View>
  )
}
