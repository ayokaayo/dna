import { DNA_MARK, IconContract, type IconNameValue, type InputPropsOf } from "@dna/contracts"
import {
  ArrowClockwise, ArrowDown, ArrowLeft, ArrowRight, ArrowSquareOut, ArrowUp, Bell, Calendar, Camera, CaretDown,
  CaretLeft, CaretRight, CaretUp, Check, Database, SidebarSimple, Sparkle, CheckCircle, Clock, Copy, DotsThree, DotsThreeVertical, DownloadSimple,
  Envelope, Eye, Moon, Sun, EyeSlash, File, Folder, Funnel, Gear, Globe, Heart, House, Image, Info, Link, List, Lock, LockOpen,
  MagnifyingGlass, MapPin, Minus, PencilSimple, Phone, DeviceMobile, Monitor, Plus, Question, ShareNetwork, SignOut, SlidersHorizontal,
  PaperPlaneRight, Stop, Paperclip, Microphone, ThumbsUp, ThumbsDown, Robot, Brain, Wrench, Terminal, Code, Play, Pause, Quotes, BookOpen, ListChecks, Hand, ShieldCheck, Lightbulb, ChatCircle,
  GraduationCap, Briefcase, Hourglass, Baby,
  SortAscending, SquaresFour, Star, Trash, UploadSimple, User, Users, Warning, WarningCircle, X, XCircle,
  IconBase,
  type Icon as PhosphorIcon,
  type IconWeight,
  type IconProps as PhosphorProps,
} from "@phosphor-icons/react"
import { defaultIconWeight, type IconWeightToken } from "@dna/tokens"
import { createContext, forwardRef, use, type ComponentType, type ReactElement, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { fgColor } from "../lib/text.ts"

export type IconProps = InputPropsOf<typeof IconContract>

const IconStyleContext = createContext<IconWeightToken>(defaultIconWeight)

/** Sets the icon style (Phosphor weight) for everything inside, such as a theme other than the default. */
export function IconStyle({ weight, children }: { weight: IconWeightToken; children: ReactNode }) {
  return <IconStyleContext value={weight}>{children}</IconStyleContext>
}

/** The line form of the current style: fill and duotone draw regular, other weights stay. */
const LINE: Partial<Record<IconWeightToken, IconWeightToken>> = { fill: "regular", duotone: "regular" }

/**
 * Agent chrome (toolbars, work lines, state marks) draws in line form: under fill, a row of copy, retry and thumbs
 * mixes solid shapes with strokes, and small solid glyphs read as blots.
 */
export function LineIcons({ children }: { children: ReactNode }) {
  const weight = use(IconStyleContext)
  return <IconStyleContext value={LINE[weight] ?? weight}>{children}</IconStyleContext>
}

/** Every glyph takes the theme's icon style unless a component asks for a specific weight, such as a bold check. */
/** Glyphs whose fill weight is a solid shape with the mark cut out (a pill for dots); under fill they draw bold. */
const OPEN_UNDER_FILL = new Set(["more-horizontal", "more-vertical"])

function styled(Glyph: PhosphorIcon, name: string): ComponentType<PhosphorProps> {
  const Styled = (props: PhosphorProps) => {
    const weight = use(IconStyleContext)
    return <Glyph weight={weight === "fill" && OPEN_UNDER_FILL.has(name) ? "bold" : weight} {...props} />
  }
  Styled.displayName = Glyph.displayName ?? "Glyph"
  return Styled
}

/** DNA's own mark, drawn as a Phosphor icon (a 256 grid) so it sizes and colours like the rest. It is solid in every weight. */
const [markX, markY, markSize] = DNA_MARK.viewBox
const markShape = (
  <g transform={`scale(${256 / markSize}) translate(${-markX} ${-markY})`}>
    {DNA_MARK.shapes.map((shape, i) => (
      <path key={i} d={shape.d} {...("transform" in shape && { transform: shape.transform })} />
    ))}
  </g>
)
const markWeights = new Map<IconWeight, ReactElement>((["thin", "light", "regular", "bold", "fill", "duotone"] as const).map((w) => [w, markShape]))
const DnaMark: PhosphorIcon = forwardRef((props, ref) => <IconBase ref={ref} {...props} weights={markWeights} />)
DnaMark.displayName = "DnaMark"

/** DNA icon names mapped to Phosphor. The Record type makes a missing name a type error. */
const GLYPHS: Record<IconNameValue, PhosphorIcon> = {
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
