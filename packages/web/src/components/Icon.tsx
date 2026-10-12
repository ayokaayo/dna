import { IconContract, type IconNameValue, type InputPropsOf } from "@dna/contracts"
import {
  ArrowClockwise, ArrowDown, ArrowLeft, ArrowRight, ArrowSquareOut, ArrowUp, Bell, Calendar, Camera, CaretDown,
  CaretLeft, CaretRight, CaretUp, Check, CheckCircle, Clock, Copy, DotsThree, DotsThreeVertical, DownloadSimple,
  Envelope, Eye, EyeSlash, File, Folder, Funnel, Gear, Globe, Heart, House, Image, Info, Link, List, Lock, LockOpen,
  MagnifyingGlass, MapPin, Minus, PencilSimple, Phone, Plus, Question, ShareNetwork, SignOut, SlidersHorizontal,
  SortAscending, SquaresFour, Star, Trash, UploadSimple, User, Users, Warning, WarningCircle, X, XCircle,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react"
import { parseProps } from "../lib/contract.ts"
import { fgColor } from "../lib/text.ts"

export type IconProps = InputPropsOf<typeof IconContract>

/** DNA icon names mapped to Phosphor. The Record type makes a missing name a type error. */
export const ICONS: Record<IconNameValue, PhosphorIcon> = {
  plus: Plus, minus: Minus, x: X, check: Check,
  "chevron-up": CaretUp, "chevron-down": CaretDown, "chevron-left": CaretLeft, "chevron-right": CaretRight,
  "arrow-up": ArrowUp, "arrow-down": ArrowDown, "arrow-left": ArrowLeft, "arrow-right": ArrowRight,
  "external-link": ArrowSquareOut,
  search: MagnifyingGlass, filter: Funnel, sort: SortAscending, sliders: SlidersHorizontal, refresh: ArrowClockwise,
  settings: Gear, menu: List, "more-horizontal": DotsThree, "more-vertical": DotsThreeVertical, grid: SquaresFour,
  trash: Trash, pencil: PencilSimple, copy: Copy, link: Link, share: ShareNetwork, download: DownloadSimple,
  upload: UploadSimple,
  info: Info, help: Question, "alert-triangle": Warning, "alert-circle": WarningCircle, "check-circle": CheckCircle,
  "x-circle": XCircle,
  user: User, users: Users, lock: Lock, unlock: LockOpen, eye: Eye, "eye-off": EyeSlash, "sign-out": SignOut,
  home: House, folder: Folder, file: File, image: Image, camera: Camera,
  mail: Envelope, phone: Phone, bell: Bell, calendar: Calendar, clock: Clock, "map-pin": MapPin, globe: Globe,
  star: Star, heart: Heart,
}

const size = { sm: "size-icon-sm", md: "size-icon-md", lg: "size-icon-lg" } as const

export function Icon(props: IconProps) {
  const p = parseProps(IconContract, props)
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
