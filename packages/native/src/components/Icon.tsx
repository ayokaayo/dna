import { IconContract, parseProps, type IconNameValue, type InputPropsOf } from "@dna/contracts"
import {
  ArrowSquareOut, CaretDown, CaretLeft, CaretRight, Check, DotsThree, File, Folder, Gear, House, Info, List,
  MagnifyingGlass, Minus, PencilSimple, Plus, Trash, User, Warning, X, type IconProps as PhosphorProps,
} from "phosphor-react-native"
import type { ComponentType } from "react"
import { View } from "react-native"
import { useTheme } from "../theme.tsx"

export type IconProps = InputPropsOf<typeof IconContract>

/** Same mapping as @dna/web, so a name shows the same glyph on every platform. */
export const ICONS: Record<IconNameValue, ComponentType<PhosphorProps>> = {
  plus: Plus, minus: Minus, x: X, check: Check, "chevron-down": CaretDown, "chevron-right": CaretRight,
  "chevron-left": CaretLeft, search: MagnifyingGlass, settings: Gear, trash: Trash, pencil: PencilSimple,
  info: Info, "alert-triangle": Warning, user: User, folder: Folder, file: File, home: House, menu: List,
  "more-horizontal": DotsThree, "external-link": ArrowSquareOut,
}

export function Icon(props: IconProps) {
  const p = parseProps(IconContract, props)
  const { tokens, color } = useTheme()
  const Glyph = ICONS[p.name]
  return (
    <View
      testID="dna:Icon"
      {...(p.label
        ? { role: "img" as const, accessible: true, accessibilityLabel: p.label }
        : { accessible: false, importantForAccessibility: "no-hide-descendants" as const, "aria-hidden": true })}
    >
      <Glyph size={tokens.iconSize[p.size]} color={color.fg[p.color]} />
    </View>
  )
}
