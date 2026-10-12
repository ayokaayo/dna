import { IconContract, type IconNameValue, type InputPropsOf } from "@dna/contracts"
import {
  ArrowSquareOut, CaretDown, CaretLeft, CaretRight, Check, DotsThree, File, Folder, Gear, House, Info, List,
  MagnifyingGlass, Minus, PencilSimple, Plus, Trash, User, Warning, X, type Icon as PhosphorIcon,
} from "@phosphor-icons/react"
import { useContractProps } from "../lib/contract.ts"
import { fgColor } from "../lib/text.ts"

export type IconProps = InputPropsOf<typeof IconContract>

/** DNA icon names mapped to Phosphor. The Record type makes a missing name a type error. */
export const ICONS: Record<IconNameValue, PhosphorIcon> = {
  plus: Plus, minus: Minus, x: X, check: Check, "chevron-down": CaretDown, "chevron-right": CaretRight,
  "chevron-left": CaretLeft, search: MagnifyingGlass, settings: Gear, trash: Trash, pencil: PencilSimple,
  info: Info, "alert-triangle": Warning, user: User, folder: Folder, file: File, home: House, menu: List,
  "more-horizontal": DotsThree, "external-link": ArrowSquareOut,
}

const size = { sm: "size-icon-sm", md: "size-icon-md", lg: "size-icon-lg" } as const

export function Icon(props: IconProps) {
  const p = useContractProps(IconContract, props)
  const Glyph = ICONS[p.name]
  const a11y = p.label ? { role: "img", "aria-label": p.label } : { "aria-hidden": true }
  return (
    <Glyph
      className={`inline-block shrink-0 ${size[p.size]} ${fgColor[p.color]}`}
      // Phosphor sizes by attribute; the class above sets the real size from the token.
      size="1em"
      {...a11y}
      data-dna="Icon"
    />
  )
}
