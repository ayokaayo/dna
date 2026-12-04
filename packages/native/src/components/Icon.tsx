import { DNA_MARK, IconContract, parseProps, type IconNameValue, type InputPropsOf } from "@dna/contracts"
import {
  ArrowClockwise, ArrowDown, ArrowLeft, ArrowRight, ArrowSquareOut, ArrowUp, Bell, Calendar, Camera, CaretDown,
  CaretLeft, CaretRight, CaretUp, Check, Database, SidebarSimple, Sparkle, CheckCircle, Clock, Copy, DotsThree, DotsThreeVertical, DownloadSimple,
  Envelope, Eye, Moon, Sun, EyeSlash, File, Folder, Funnel, Gear, Globe, Heart, House, Image, Info, Link, List, Lock, LockOpen,
  MagnifyingGlass, MapPin, Minus, PencilSimple, Phone, DeviceMobile, Monitor, Plus, Question, ShareNetwork, SignOut, SlidersHorizontal,
  PaperPlaneRight, Stop, Paperclip, Microphone, ThumbsUp, ThumbsDown, Robot, Brain, Wrench, Terminal, Code, Play, Pause, Quotes, BookOpen, ListChecks, Hand, ShieldCheck, Lightbulb, ChatCircle,
  GraduationCap, Briefcase, Hourglass, Baby,
  SortAscending, SquaresFour, Star, Trash, UploadSimple, User, Users, Warning, WarningCircle, X, XCircle,
  type IconProps as PhosphorProps,
} from "phosphor-react-native"
import { createContext, use, type ComponentType, type ReactNode } from "react"
import type { IconWeightToken } from "@dna/tokens"
import { View } from "react-native"
import Svg, { Path } from "react-native-svg"
import { useTheme } from "../theme.tsx"

export type IconProps = InputPropsOf<typeof IconContract>

const IconStyleContext = createContext<IconWeightToken | null>(null)

/** Sets the icon style (Phosphor weight) for everything inside; otherwise icons follow the theme's. Same as @dna/web. */
export function IconStyle({ weight, children }: { weight: IconWeightToken; children: ReactNode }) {
  return <IconStyleContext value={weight}>{children}</IconStyleContext>
}

/** The line form of the current style: fill and duotone draw regular, other weights stay. Same as @dna/web. */
const LINE: Partial<Record<IconWeightToken, IconWeightToken>> = { fill: "regular", duotone: "regular" }

/** Agent chrome (toolbars, work lines, state marks) draws in line form. Same as @dna/web. */
export function LineIcons({ children }: { children: ReactNode }) {
  const { tokens } = useTheme()
  const weight = use(IconStyleContext) ?? tokens.iconWeight
  return <IconStyleContext value={LINE[weight] ?? weight}>{children}</IconStyleContext>
}

/** Glyphs whose fill weight is a solid shape with the mark cut out (a pill for dots); under fill they draw bold. Same as @dna/web. */
const OPEN_UNDER_FILL = new Set(["more-horizontal", "more-vertical"])

function styled(Glyph: ComponentType<PhosphorProps>, name: string): ComponentType<PhosphorProps> {
  const Styled = (props: PhosphorProps) => {
    const { tokens } = useTheme()
    const weight = use(IconStyleContext) ?? tokens.iconWeight
    return <Glyph weight={weight === "fill" && OPEN_UNDER_FILL.has(name) ? "bold" : weight} {...props} />
  }
  return Styled
}

/** DNA's own mark, sized and coloured like the Phosphor glyphs. It is solid in every weight. Same as @dna/web. */
function DnaMark({ size = 24, color = "#000", style }: PhosphorProps) {
  return (
    <Svg width={size} height={size} viewBox={DNA_MARK.viewBox.join(" ")} style={style}>
      {DNA_MARK.shapes.map((shape, i) => (
        <Path key={i} d={shape.d} fill={color} {...("transform" in shape && { transform: shape.transform })} />
      ))}
    </Svg>
  )
}

/** Same mapping as @dna/web, so a name shows the same glyph on every platform. */
const GLYPHS: Record<IconNameValue, ComponentType<PhosphorProps>> = {
  plus: Plus, minus: Minus, x: X, check: Check,
  "chevron-up": CaretUp, "chevron-down": CaretDown, "chevron-left": CaretLeft, "chevron-right": CaretRight,
  "arrow-up": ArrowUp, "arrow-down": ArrowDown, "arrow-left": ArrowLeft, "arrow-right": ArrowRight,
  "external-link": ArrowSquareOut,
  search: MagnifyingGlass, filter: Funnel, sort: SortAscending, sliders: SlidersHorizontal, refresh: ArrowClockwise,
  settings: Gear, menu: List, sidebar: SidebarSimple, database: Database, sparkle: Sparkle, dna: DnaMark, "more-horizontal": DotsThree, "more-vertical": DotsThreeVertical, grid: SquaresFour,
  trash: Trash, pencil: PencilSimple, copy: Copy, link: Link, share: ShareNetwork, download: DownloadSimple,
  upload: UploadSimple,
  info: Info, help: Question, "alert-triangle": Warning, "alert-circle": WarningCircle, "check-circle": CheckCircle,
  "x-circle": XCircle,
  user: User, users: Users, lock: Lock, unlock: LockOpen, eye: Eye, "eye-off": EyeSlash, "sign-out": SignOut,
  home: House, folder: Folder, file: File, image: Image, camera: Camera,
  mail: Envelope, phone: Phone, mobile: DeviceMobile, monitor: Monitor, bell: Bell, calendar: Calendar, clock: Clock, "map-pin": MapPin, globe: Globe,
  star: Star, heart: Heart, sun: Sun, moon: Moon,
  // Working with agents.
  send: PaperPlaneRight, stop: Stop, paperclip: Paperclip, mic: Microphone, "thumbs-up": ThumbsUp, "thumbs-down": ThumbsDown,
  bot: Robot, brain: Brain, wrench: Wrench, terminal: Terminal, code: Code, play: Play, pause: Pause, quote: Quotes,
  book: BookOpen, "list-checks": ListChecks, hand: Hand, shield: ShieldCheck, lightbulb: Lightbulb, chat: ChatCircle,
  // Staff and rosters.
  "graduation-cap": GraduationCap, briefcase: Briefcase, hourglass: Hourglass, baby: Baby,
}

export const ICONS = Object.fromEntries(Object.entries(GLYPHS).map(([k, g]) => [k, styled(g, k)])) as Record<IconNameValue, ComponentType<PhosphorProps>>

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
