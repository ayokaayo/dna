import { IconContract, parseProps, type IconNameValue, type InputPropsOf } from "@dna/contracts"
import {
  ArrowClockwise, ArrowDown, ArrowLeft, ArrowRight, ArrowSquareOut, ArrowUp, Bell, Calendar, Camera, CaretDown,
  CaretLeft, CaretRight, CaretUp, Check, CheckCircle, Clock, Copy, DotsThree, DotsThreeVertical, DownloadSimple,
  Envelope, Eye, Moon, Sun, EyeSlash, File, Folder, Funnel, Gear, Globe, Heart, House, Image, Info, Link, List, Lock, LockOpen,
  MagnifyingGlass, MapPin, Minus, PencilSimple, Phone, Plus, Question, ShareNetwork, SignOut, SlidersHorizontal,
  SortAscending, SquaresFour, Star, Trash, UploadSimple, User, Users, Warning, WarningCircle, X, XCircle,
  type IconProps as PhosphorProps,
} from "phosphor-react-native"
import { createContext, use, type ComponentType, type ReactNode } from "react"
import type { IconWeightToken } from "@dna/tokens"
import { View } from "react-native"
import { useTheme } from "../theme.tsx"

export type IconProps = InputPropsOf<typeof IconContract>

const IconStyleContext = createContext<IconWeightToken | null>(null)

/** Sets the icon style (Phosphor weight) for everything inside; otherwise icons follow the theme's. Same as @dna/web. */
export function IconStyle({ weight, children }: { weight: IconWeightToken; children: ReactNode }) {
  return <IconStyleContext value={weight}>{children}</IconStyleContext>
}

function styled(Glyph: ComponentType<PhosphorProps>): ComponentType<PhosphorProps> {
  const Styled = (props: PhosphorProps) => {
    const { tokens } = useTheme()
    return <Glyph weight={use(IconStyleContext) ?? tokens.iconWeight} {...props} />
  }
  return Styled
}

/** Same mapping as @dna/web, so a name shows the same glyph on every platform. */
const GLYPHS: Record<IconNameValue, ComponentType<PhosphorProps>> = {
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
  star: Star, heart: Heart, sun: Sun, moon: Moon,
}

export const ICONS = Object.fromEntries(Object.entries(GLYPHS).map(([k, g]) => [k, styled(g)])) as Record<IconNameValue, ComponentType<PhosphorProps>>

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
