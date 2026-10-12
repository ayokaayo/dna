import { ButtonContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { use } from "react"
import { Pressable, Text } from "react-native"
import { DialogActionContext, DialogOpenContext } from "../lib/dialog.ts"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"

export type ButtonProps = InputPropsOf<typeof ButtonContract> & { onPress?: () => void }

export function Button(props: ButtonProps) {
  const p = parseProps(ButtonContract, props)
  const { tokens, color } = useTheme()
  const openDialog = use(DialogOpenContext)
  const closeDialog = use(DialogActionContext)
  const Glyph = p.icon ? ICONS[p.icon] : null

  const palette = {
    primary: { bg: color.bg.accent, hover: color.bg["accent-hover"], fg: color.fg["on-accent"] },
    secondary: { bg: color.bg.neutral, hover: color.bg["neutral-hover"], fg: color.fg.default },
    ghost: { bg: "transparent", hover: color.bg.neutral, fg: color.fg.default },
    danger: { bg: color.bg.danger, hover: color.bg["danger-hover"], fg: color.fg["on-danger"] },
  }[p.variant]
  const fg = p.isDisabled ? color.fg.disabled : palette.fg
  const height = tokens.controlSize[p.size]
  const label = tokens.text["label.md"]

  return (
    <Pressable
      testID="dna:Button"
      role="button"
      accessibilityLabel={p.label}
      accessibilityState={{ disabled: p.isDisabled }}
      disabled={p.isDisabled}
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
        alignSelf: "flex-start",
      })}
    >
      {Glyph && <Glyph size={tokens.iconSize[p.size === "lg" ? "md" : "sm"]} color={fg} />}
      {!p.hideLabel && <Text style={{ ...label, fontWeight: label.fontWeight as "500", color: fg }}>{p.label}</Text>}
    </Pressable>
  )
}
