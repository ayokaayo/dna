/**
 * Theme generator: theme parameters in, DTCG token trees out.
 *
 * Pure and browser-safe. The build writes its output to generated/dtcg and
 * compiles it; the gallery Themes tab runs the same function live.
 */
import { contrast, fromHex, toHex, toSrgb, type Oklch, type Srgb } from "./color.ts"
import { ROLE_PATCHES, ROLES, type Min, type Mode, type Ref, type RoleRule, type Scale } from "./roles.ts"
import { PALETTE, ThemeParams, type PaletteHue, type ThemeParamsInput } from "./schema.ts"

export const NEUTRAL_STEPS = [0, 50, 100, 200, 300, 400, 450, 500, 600, 700, 800, 900, 950] as const
/** Palette and brand steps: 400 is the centre, 100 the lightest, 700 the darkest. */
export const CHROMATIC_STEPS = [100, 200, 300, 400, 500, 600, 700] as const

/** Greys need many close steps for surfaces in both modes. */
const NEUTRAL_LIGHTNESS: Record<number, number> = {
  0: 1, 50: 0.982, 100: 0.962, 200: 0.922, 300: 0.86, 400: 0.73,
  // 450 is the lightest grey that still gives a control's edge 3:1 on white.
  450: 0.665, 500: 0.6, 600: 0.5, 700: 0.42, 800: 0.31, 900: 0.23, 950: 0.16,
}

/** One lightness per step, shared by every palette colour, so a step looks equally light in every hue. */
const CHROMATIC_LIGHTNESS: Record<number, number> = {
  100: 0.96, 200: 0.9, 300: 0.81, 400: 0.7, 500: 0.59, 600: 0.49, 700: 0.39,
}

/**
 * The calibrated palette: OKLCH hue and peak chroma per colour, tuned so the
 * colours read as equally strong. Brown is orange with the saturation taken out.
 */
export const PALETTE_BASE: Record<PaletteHue, { h: number; c: number }> = {
  red: { h: 25, c: 0.17 },
  orange: { h: 55, c: 0.15 },
  yellow: { h: 95, c: 0.14 },
  green: { h: 145, c: 0.14 },
  teal: { h: 185, c: 0.1 },
  blue: { h: 255, c: 0.14 },
  purple: { h: 300, c: 0.15 },
  pink: { h: 350, c: 0.15 },
  brown: { h: 55, c: 0.07 },
}

/** Chroma of a typical palette colour; a master colour above or below it scales the palette up or down. */
const REFERENCE_CHROMA = 0.14
/** Most a palette hue may turn towards the master colour, in degrees, so red always stays red. */
const MAX_HUE_PULL = 15

const hueDelta = (from: number, to: number) => ((to - from + 540) % 360) - 180

/**
 * Adapts one palette colour to the master colour: saturation moves towards
 * the master's, and the hue turns part of the way towards it.
 */
export function harmonise(base: { h: number; c: number }, master: Oklch | null, harmony: number): { h: number; c: number } {
  if (!master || harmony === 0) return base
  const ratio = Math.min(1.25, Math.max(0.2, master.c / REFERENCE_CHROMA))
  const c = base.c * (1 + (ratio - 1) * harmony)
  // A near-grey master has no meaningful hue, so it only mutes.
  const hueWeight = Math.min(1, master.c / 0.04)
  const d = hueDelta(base.h, master.h)
  const pull = Math.sign(d) * Math.min(Math.abs(d) * 0.5, MAX_HUE_PULL) * harmony * hueWeight
  return { h: (base.h + pull + 360) % 360, c }
}

export interface ContrastCheck {
  mode: Mode
  role: string
  against: string
  ratio: number
  min: number
  /** Set when the generator had to move away from the preferred step. */
  movedFrom?: number
}

export interface GeneratedTheme {
  name: string
  params: ThemeParams
  /** DTCG tree of mode-independent tokens (colour scales, type, space, shape, motion). */
  shared: Record<string, unknown>
  /** DTCG tree per mode holding semantic colour aliases. */
  modes: Record<Mode, Record<string, unknown>>
  contrast: ContrastCheck[]
}

export class ThemeError extends Error {}

type Tree = Record<string, unknown>

const round = (n: number, d = 4) => Math.round(n * 10 ** d) / 10 ** d
const px = (value: number) => ({ value: Math.round(value), unit: "px" })

function scale(hue: number, chroma: number, steps: readonly number[], isNeutral: boolean): Map<number, Oklch> {
  const out = new Map<number, Oklch>()
  for (const step of steps) {
    const l = (isNeutral ? NEUTRAL_LIGHTNESS : CHROMATIC_LIGHTNESS)[step]!
    // Chroma peaks in the mid tones and tapers towards white and black; neutrals keep a flat tint.
    const taper = isNeutral ? Math.min(1, (1 - l) * 6) : Math.max(0.25, 1 - Math.abs(l - 0.6) * 1.5)
    out.set(step, { l, c: chroma * taper, h: hue })
  }
  return out
}

function colorValue(c: Oklch) {
  const rgb = toSrgb(c)
  return {
    $value: { colorSpace: "srgb", components: [round(rgb.r), round(rgb.g), round(rgb.b)], hex: toHex(rgb) },
    $extensions: { "dna.oklch": [round(c.l), round(c.c), round(c.h, 2)] },
  }
}

function setPath(tree: Tree, path: string[], value: unknown): void {
  let node = tree
  for (const key of path.slice(0, -1)) node = (node[key] ??= {}) as Tree
  node[path.at(-1)!] = value
}

function getPath(tree: Tree, path: string[]): Tree | undefined {
  let node: unknown = tree
  for (const key of path) node = (node as Tree | undefined)?.[key]
  return node as Tree | undefined
}

export function generateTheme(input: ThemeParamsInput): GeneratedTheme {
  const params = ThemeParams.parse(input)
  const { color, type, space, shape, motion } = params

  // Colour scales
  const master = color.master ? fromHex(color.master) : null
  const h = color.harmony
  const palette = Object.fromEntries(
    PALETTE.map((name) => {
      const { h: hue, c } = harmonise(PALETTE_BASE[name], master, h)
      return [name, scale(hue, c * color.vividness, CHROMATIC_STEPS, false)]
    }),
  ) as Record<PaletteHue, Map<number, Oklch>>

  // Greys lean towards the master colour and pick up a faint tint of it.
  const neutralHue = master ? (color.neutralHue + hueDelta(color.neutralHue, master.h) * h + 360) % 360 : color.neutralHue
  const neutralChroma = color.neutralChroma + (master ? h * Math.min(master.c * 0.12, 0.012) : 0)
  const neutral = scale(neutralHue, neutralChroma, NEUTRAL_STEPS, true)

  // The brand scale: the master colour's hue and chroma, with its exact shade at the nearest step.
  const brand = scale(master?.h ?? 0, master?.c ?? 0, CHROMATIC_STEPS, false)
  let brandStep: number | undefined
  if (master) {
    brandStep = CHROMATIC_STEPS.reduce((best, s) =>
      Math.abs(CHROMATIC_LIGHTNESS[s]! - master.l) < Math.abs(CHROMATIC_LIGHTNESS[best]! - master.l) ? s : best,
    )
    brand.set(brandStep, master)
  }

  // Roles name scales by job; this maps each job to the token scale that carries it.
  // A neutral accent (chosen, or no master colour to draw from) runs on the grey scale.
  const neutralAccent = color.accent === "neutral" || !master
  const tokenScale: Record<Scale, string> = {
    neutral: "neutral",
    accent: neutralAccent ? "neutral" : "brand",
    danger: color.status.danger,
    warning: color.status.warning,
    success: color.status.success,
    info: color.status.info,
  }
  const all: Record<string, Map<number, Oklch>> = { neutral, brand, ...palette }
  const scales = Object.fromEntries(Object.entries(tokenScale).map(([role, name]) => [role, all[name]!])) as Record<
    Scale,
    Map<number, Oklch>
  >

  const colorTree: Tree = { $type: "color" }
  for (const [name, steps] of Object.entries(all)) {
    colorTree[name] = Object.fromEntries([...steps].map(([step, c]) => [String(step), colorValue(c)]))
  }
  if (brandStep !== undefined) {
    const t = (colorTree.brand as Tree)[String(brandStep)] as Tree
    t.$description = "The master colour, exactly"
  }
  // Scrim strength comes from the overlay.scrim role in each mode, so the overlay preset is defined in one place.
  const scrimAlpha = (m: Mode) => (ROLES[m]["overlay.scrim"] as { alpha: number }).alpha
  colorTree["scrim"] = { $value: { colorSpace: "srgb", components: [0, 0, 0], alpha: scrimAlpha("light"), hex: "#000000" } }
  colorTree["scrim-strong"] = { $value: { colorSpace: "srgb", components: [0, 0, 0], alpha: scrimAlpha("dark"), hex: "#000000" } }

  // Type: a modular scale around the base size
  const t = (n: number) => px(type.baseSize * type.ratio ** n)
  const sizes = { xs: t(-2), sm: t(-1), md: t(0), lg: t(1), xl: t(2), "2xl": t(3), "3xl": t(5) }
  const font = {
    family: { $type: "fontFamily", text: { $value: type.text }, heading: { $value: type.heading }, code: { $value: type.code } },
    size: { $type: "dimension", ...Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, { $value: v }])) },
    weight: { $type: "fontWeight", ...Object.fromEntries(Object.entries(type.weights).map(([k, v]) => [k, { $value: v }])) },
    "line-height": { $type: "number", tight: { $value: 1.2 }, snug: { $value: 1.35 }, normal: { $value: 1.5 } },
  }
  // Headings and display text take the theme's tracking, in px at their own size, so native gets the same value.
  const tracking = (size: string, family: string) =>
    family === "heading" ? Math.round(type.tracking * sizes[size as keyof typeof sizes].value * 100) / 100 : 0
  const style = (size: string, weight: string, lh: string, family = "text") => ({
    $value: {
      fontFamily: `{font.family.${family}}`,
      fontSize: `{font.size.${size}}`,
      fontWeight: `{font.weight.${weight}}`,
      lineHeight: `{font.line-height.${lh}}`,
      letterSpacing: { value: tracking(size, family), unit: "px" },
    },
  })
  const text = {
    $type: "typography",
    body: { sm: style("sm", "regular", "normal"), md: style("md", "regular", "normal") },
    label: { sm: style("xs", "medium", "snug"), md: style("sm", "medium", "snug") },
    heading: { sm: style("lg", "semibold", "snug", "heading"), md: style("xl", "semibold", "tight", "heading"), lg: style("2xl", "bold", "tight", "heading") },
    display: { md: style("3xl", "bold", "tight", "heading") },
    code: { md: style("sm", "regular", "normal", "code") },
  }

  // Space and control sizes: multiples of the base unit, scaled by density
  const u = (m: number) => ({ $value: px(m * space.base * space.density) })
  const spaceTree = {
    $type: "dimension",
    none: u(0), "3xs": u(0.5), "2xs": u(1), xs: u(2), sm: u(3), md: u(4), lg: u(6), xl: u(8), "2xl": u(12), "3xl": u(16),
  }
  const size = {
    $type: "dimension",
    control: { sm: u(7), md: u(9), lg: u(11) },
    icon: { sm: { $value: px(type.baseSize * 0.875) }, md: { $value: px(type.baseSize) }, lg: { $value: px(type.baseSize * 1.25) } },
    // Widths of modal panels, in body-text ems so they scale with the type.
    dialog: { sm: { $value: px(type.baseSize * 24) }, md: { $value: px(type.baseSize * 32) }, lg: { $value: px(type.baseSize * 44) } },
    // The reading measure of a conversation: transcript and composer share it, centred in wider screens.
    content: { md: { $value: px(type.baseSize * 48) } },
    // The halo around the few objects that matter most on a screen (the chat composer first), after Cloudflare's
    // big search box: the gap between the object's own stroke and the outer ring.
    halo: { gap: u(1.5) },
    // A panel docked beside a screen, such as the assistant: room for a chat's measure at body size without
    // crowding the screen at the expanded size class.
    panel: { md: { $value: px(400) } },
    // App navigation, at the sizes of Cloudflare's dashboard (its open-source Kumo library): the sidebar open
    // and as an icon rail, the bars that line up across it (top bar and sidebar header; sidebar footer), and a nav row.
    sidebar: { md: { $value: px(260) }, rail: { $value: px(57) } },
    bar: { md: { $value: px(58) }, sm: { $value: px(48) } },
    nav: { sm: { $value: px(28) }, md: { $value: px(34) } },
  }

  // Shape
  const r = shape.radius
  const radius = {
    $type: "dimension",
    none: { $value: px(0) }, sm: { $value: px(r / 2) }, md: { $value: px(r) }, lg: { $value: px(r * 1.5) },
    xl: { $value: px(r * 2) }, full: { $value: px(9999) },
  }
  const layer = (y: number, blur: number, a: number) => ({
    color: { colorSpace: "srgb", components: [0, 0, 0], alpha: round(a * shape.depth, 3), hex: "#000000" },
    offsetX: px(0), offsetY: px(y * shape.depth), blur: px(blur * shape.depth), spread: px(0),
  })
  // Stroke widths: one for every control edge and border, one for focus, which thickens the same stroke.
  const border = {
    $type: "dimension",
    width: {
      default: { $value: px(shape.stroke), $description: "Control edges and borders" },
      focus: { $value: px(shape.stroke + 1), $description: "The same stroke while focused" },
    },
  }
  const shadow = {
    $type: "shadow",
    raised: { $value: [layer(1, 2, 0.06), layer(1, 3, 0.1)] },
    overlay: { $value: [layer(8, 24, 0.16), layer(2, 6, 0.08)] },
    halo: { $value: [layer(3, 6, 0.3), layer(3, 3, 0.15)], $description: "The lift of a haloed object inside its ring" },
  }
  if (shape.shadowStyle === "hard") {
    const hard = (distance: number) => ({
      color: { colorSpace: "srgb", components: [0, 0, 0], alpha: shape.depth === 0 ? 0 : 1, hex: "#000000" },
      offsetX: px(distance * shape.depth), offsetY: px(distance * shape.depth), blur: px(0), spread: px(0),
    })
    shadow.raised.$value = [hard(4)]
    shadow.overlay.$value = [hard(8)]
    shadow.halo.$value = [hard(4)]
  }

  // Motion: speed 0 turns animation off
  const ms = (base: number) => ({ $value: { value: motion.speed === 0 ? 0 : Math.round(base / motion.speed), unit: "ms" } })
  const duration = { $type: "duration", instant: ms(0), fast: ms(120), normal: ms(200), layout: ms(250), slow: ms(320) }
  const easing = {
    $type: "cubicBezier",
    standard: { $value: [0.2, 0, 0, 1], $description: "Things that change in place: colour, size, position" },
    enter: { $value: [0, 0, 0.2, 1], $description: "Things arriving: starts fast, settles gently" },
    exit: { $value: [0.4, 0, 1, 1], $description: "Things leaving: starts gently, ends fast" },
    layout: { $value: [0.77, 0, 0.175, 1], $description: "Layout that resizes, such as a sidebar collapsing: slow at both ends" },
  }
  // Micro-interactions: one place for how far things move. Intensity 0 leaves fades only.
  const away = (amount: number) => Math.round((1 - amount * motion.intensity) * 1000) / 1000
  const motionTree = {
    press: {
      scale: { $type: "number", $value: away(0.03), $description: "Scale of a control while pressed" },
    },
    enter: {
      scale: { $type: "number", $value: away(0.04), $description: "Starting scale of an overlay as it appears" },
      offset: {
        $type: "dimension",
        $value: { value: Math.round(8 * motion.intensity), unit: "px" },
        $description: "How far an overlay slides up as it appears",
      },
    },
    spin: {
      period: { $type: "duration", ...ms(800), $description: "One full turn of a spinner. Speed 0 stops it" },
    },
  }

  // The overlay preset: every modal surface sits on a blurred, lightly dimmed backdrop (dim is the overlay.scrim role).
  const blur = {
    $type: "dimension",
    overlay: { $value: { value: 8, unit: "px" }, $description: "Backdrop blur behind dialogs and modals" },
  }
  const shared: Tree = { color: colorTree, font, text, space: spaceTree, size, radius, border, shadow, duration, easing, motion: motionTree, blur }

  // Semantic roles per mode
  const checks: ContrastCheck[] = []
  const modes = {} as Record<Mode, Tree>
  for (const mode of ["light", "dark"] as const) {
    const resolved = new Map<string, Ref | "alpha">()
    const rgbOf = (role: string): Srgb => {
      const ref = resolved.get(role)
      if (!ref || ref === "alpha") throw new ThemeError(`Role "${role}" used before it is defined`)
      return toSrgb(scales[ref[0]].get(ref[1])!)
    }
    const minOf = (m: Min) => (m === "text" ? color.minContrast : 3)
    const stepsOf = (s: Scale) => (tokenScale[s] === "neutral" ? NEUTRAL_STEPS : CHROMATIC_STEPS) as readonly number[]
    const rules: Record<string, RoleRule> = {
      ...ROLES[mode],
      ...(neutralAccent && ROLE_PATCHES.neutralAccent[mode]),
      ...(color.text === "soft" && ROLE_PATCHES.softText[mode]),
      ...(color.strokes === "soft" && ROLE_PATCHES.softStrokes[mode]),
      ...(color.strokes === "strong" && ROLE_PATCHES.strongStrokes[mode]),
      ...(color.strokes === "graphic" && ROLE_PATCHES.graphicStrokes[mode]),
    } as Record<string, RoleRule>

    for (const [role, rule] of Object.entries(rules) as Array<[string, RoleRule]>) {
      if ("alpha" in rule) {
        resolved.set(role, "alpha")
        continue
      }
      if ("shift" in rule) {
        const base = resolved.get(rule.shift)
        if (!base || base === "alpha") throw new ThemeError(`Role "${role}" shifts unknown role "${rule.shift}"`)
        const steps = stepsOf(base[0])
        const i = Math.min(steps.length - 1, Math.max(0, steps.indexOf(base[1]) + rule.by))
        resolved.set(role, [base[0], steps[i]!])
        continue
      }
      if ("pick" in rule) {
        const bg = rgbOf(rule.against)
        const ranked = rule.pick
          .map((ref) => ({ ref, ratio: contrast(toSrgb(scales[ref[0]].get(ref[1])!), bg) }))
          .sort((a, b) => b.ratio - a.ratio)
        const best = ranked[0]!
        const min = minOf(rule.min)
        if (best.ratio < min) {
          throw new ThemeError(`${mode}: no text colour reaches ${min}:1 on "${rule.against}" for "${role}" (best ${best.ratio.toFixed(2)})`)
        }
        resolved.set(role, best.ref)
        checks.push({ mode, role, against: rule.against, ratio: round(best.ratio, 2), min })
        continue
      }
      if (!rule.carriesText && (!rule.against || !rule.min)) {
        resolved.set(role, rule.ref)
        continue
      }
      // Walk the scale from the preferred step until every requirement is met,
      // trying the direction away from the background first.
      const [s, preferred] = rule.ref
      const steps = stepsOf(s)
      // A text-carrying fill with no boundary check is walked against the surface for direction only.
      const bg = rgbOf(rule.against ?? "bg.surface")
      const min = rule.against && rule.min ? minOf(rule.min) : 1
      const textMin = color.minContrast
      const white = toSrgb(scales.neutral.get(0)!)
      const ink = toSrgb(scales.neutral.get(950)!)
      const at = (i: number) => toSrgb(scales[s].get(steps[i]!)!)
      const meets = (i: number) =>
        contrast(at(i), bg) >= min &&
        (!rule.carriesText || Math.max(contrast(at(i), white), contrast(at(i), ink)) >= textMin)
      const start = steps.indexOf(preferred)
      const away = (bg.r + bg.g + bg.b) / 3 > 0.5 ? 1 : -1
      let i = -1
      for (const dir of [away, -away]) {
        for (let j = start; j >= 0 && j < steps.length; j += dir) {
          if (meets(j)) {
            i = j
            break
          }
        }
        if (i !== -1) break
      }
      if (i === -1 && rule.fallback && contrast(toSrgb(scales[rule.fallback[0]].get(rule.fallback[1])!), bg) >= min) {
        resolved.set(role, rule.fallback)
        const ratio = contrast(toSrgb(scales[rule.fallback[0]].get(rule.fallback[1])!), bg)
        checks.push({ mode, role, against: rule.against!, ratio: round(ratio, 2), min, movedFrom: preferred })
        continue
      }
      if (i === -1) {
        const why = rule.carriesText ? ` while carrying ${textMin}:1 text` : ""
        throw new ThemeError(`${mode}: "${role}" cannot reach ${min}:1 against "${rule.against ?? "bg.surface"}"${why} on the ${s} scale`)
      }
      resolved.set(role, [s, steps[i]!])
      if (!rule.against || !rule.min) continue
      const ratio = contrast(at(i), bg)
      const check: ContrastCheck = { mode, role, against: rule.against, ratio: round(ratio, 2), min }
      if (steps[i] !== preferred) check.movedFrom = preferred
      checks.push(check)
    }

    const tree: Tree = { color: { $type: "color" } }
    for (const [role, ref] of resolved) {
      const value = ref === "alpha" ? (mode === "dark" ? "{color.scrim-strong}" : "{color.scrim}") : `{color.${tokenScale[ref[0]]}.${ref[1]}}`
      setPath(tree.color as Tree, role.split("."), { $value: value })
    }
    modes[mode] = tree
  }

  // Overrides last, so they win over everything generated
  for (const [key, value] of Object.entries(params.overrides)) {
    const [path, mode] = key.split("@") as [string, Mode | undefined]
    if (mode && mode !== "light" && mode !== "dark") throw new ThemeError(`Override "${key}": unknown mode`)
    const target = mode ? modes[mode] : shared
    const parts = path.split(".")
    const existing = getPath(target, parts)
    if (!existing || !("$value" in existing)) throw new ThemeError(`Override "${key}" does not name a generated token`)
    existing.$value = value
  }

  // Re-check contrast on the final values, so an override cannot quietly break readability.
  const rgbAt = (mode: Mode, role: string): Srgb => {
    const alias = getPath(modes[mode], ["color", ...role.split(".")])?.$value
    const m = typeof alias === "string" ? /^\{(.+)\}$/.exec(alias) : null
    const value = m ? getPath(shared, m[1]!.split("."))?.$value : undefined
    const comps = (value as { components?: number[] } | undefined)?.components
    if (!comps) throw new ThemeError(`${mode}: "${role}" must alias a generated colour, got ${JSON.stringify(alias)}`)
    return { r: comps[0]!, g: comps[1]!, b: comps[2]! }
  }
  for (const check of checks) {
    check.ratio = round(contrast(rgbAt(check.mode, check.role), rgbAt(check.mode, check.against)), 2)
    if (check.ratio < check.min) {
      throw new ThemeError(`${check.mode}: "${check.role}" on "${check.against}" is ${check.ratio}:1, below ${check.min}:1 (check the overrides)`)
    }
  }

  return { name: params.name, params, shared, modes, contrast: checks }
}
