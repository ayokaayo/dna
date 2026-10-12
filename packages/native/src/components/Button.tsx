import { ButtonContract, parseProps, placementIssues, type InputPropsOf } from "@dna/contracts"
import { use } from "react"
import { Animated, Pressable, Text } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { DialogActionContext, DialogOpenContext } from "../lib/dialog.ts"
import { usePressScale } from "../lib/motion.ts"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"

export type ButtonProps = InputPropsOf<typeof ButtonContract> & { onPress?: () => void }

export function Button(props: ButtonProps) {
  const p = parseProps(ButtonContract, props)
  const misplaced = placementIssues(ButtonContract, props, use(EnclosedContext))
  if (misplaced.length > 0) throw new Error(`<Button> ${misplaced.join(" ")}`)
  const { tokens, color } = useTheme()
  const press = usePressScale()
  const openDialog = use(DialogOpenContext)
  const closeDialog = use(DialogActionContext)
  const Start = p.iconStart ? ICONS[p.iconStart] : null
  const End = p.iconEnd && !p.hideLabel ? ICONS[p.iconEnd] : null

  const palette = {
    primary: { bg: color.bg.accent, hover: color.bg["accent-hover"], fg: color.fg["on-accent"], edge: color.border.accent },
    secondary: { bg: color.bg.neutral, hover: color.bg["neutral-hover"], fg: color.fg.default, edge: "transparent" },
    ghost: { bg: "transparent", hover: color.bg.neutral, fg: color.fg.default, edge: "transparent" },
    danger: { bg: color.bg.danger, hover: color.bg["danger-hover"], fg: color.fg["on-danger"], edge: "transparent" },
  }[p.variant]
  const fg = p.isDisabled ? color.fg.disabled : palette.fg
  const height = tokens.controlSize[p.size]
  const label = tokens.text["label.md"]
  const glyph = tokens.iconSize[p.size === "lg" ? "md" : "sm"]

  return (
    <Animated.View style={[{ alignSelf: "flex-start" }, press.style]}>
      <Pressable
        testID="dna:Button"
        role="button"
        accessibilityLabel={p.label}
        accessibilityState={{ disabled: p.isDisabled }}
        disabled={p.isDisabled}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        onPress={() => {
          props.onPress?.()
          openDialog?.()
          closeDialog?.()
        }}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
          height,
          minWidth: p.hideLabel ? height : undefined,
          paddingHorizontal: p.hideLabel ? 0 : tokens.space[p.size === "sm" ? "sm" : p.size === "lg" ? "lg" : "md"],
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: tokens.space.xs,
          borderRadius: tokens.radius.md,
          backgroundColor: p.isDisabled ? color.bg.neutral : pressed || hovered ? palette.hover : palette.bg,
        })}
      >
        {Start && <Start size={glyph} color={fg} />}
        {!p.hideLabel && <Text style={{ ...label, fontWeight: label.fontWeight as "500", color: fg }}>{p.label}</Text>}
        {End && <End size={glyph} color={fg} />}
      </Pressable>
    </Animated.View>
  )
}
