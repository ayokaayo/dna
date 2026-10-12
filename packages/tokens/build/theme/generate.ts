/**
 * Theme generator: theme parameters in, DTCG token trees out.
 *
 * Pure and browser-safe. The build writes its output to generated/dtcg and
 * compiles it; the playground runs the same function live.
 */
import { contrast, toHex, toSrgb, type Oklch, type Srgb } from "./color.ts"
import { ROLES, type Min, type Mode, type Ref, type RoleRule, type Scale } from "./roles.ts"
import { ThemeParams, type ThemeParamsInput } from "./schema.ts"

export const NEUTRAL_STEPS = [0, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const
export const CHROMATIC_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const

/** Lightness per step, shared by every scale so steps line up across hues. */
const LIGHTNESS: Record<number, number> = {
  0: 1,
  50: 0.982,
  100: 0.962,
  200: 0.922,
  300: 0.86,
  400: 0.73,
  500: 0.6,
  600: 0.5,
  700: 0.42,
  800: 0.31,
  900: 0.23,
  950: 0.16,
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
    const l = LIGHTNESS[step]!
    // Chroma peaks in the mid tones and tapers towards white and black; neutrals keep a flat tint.
    const taper = isNeutral ? Math.min(1, (1 - l) * 6) : Math.max(0.25, 1 - Math.abs(l - 0.58) * 1.5)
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
  const scales: Record<Scale, Map<number, Oklch>> = {
    neutral: scale(color.neutralHue, color.neutralChroma, NEUTRAL_STEPS, true),
    accent: scale(color.accentHue, color.accentChroma, CHROMATIC_STEPS, false),
    danger: scale(color.dangerHue, color.statusChroma, CHROMATIC_STEPS, false),
    success: scale(color.successHue, color.statusChroma * 0.85, CHROMATIC_STEPS, false),
    warning: scale(color.warningHue, color.statusChroma * 0.9, CHROMATIC_STEPS, false),
  }
  const colorTree: Tree = { $type: "color" }
  for (const [name, steps] of Object.entries(scales)) {
    colorTree[name] = Object.fromEntries([...steps].map(([step, c]) => [String(step), colorValue(c)]))
  }
  colorTree["scrim"] = { $value: { colorSpace: "srgb", components: [0, 0, 0], alpha: 0.5, hex: "#000000" } }
  colorTree["scrim-strong"] = { $value: { colorSpace: "srgb", components: [0, 0, 0], alpha: 0.6, hex: "#000000" } }

  // Type: a modular scale around the base size
  const t = (n: number) => px(type.baseSize * type.ratio ** n)
  const sizes = { xs: t(-2), sm: t(-1), md: t(0), lg: t(1), xl: t(2), "2xl": t(3), "3xl": t(5) }
  const font = {
    family: { $type: "fontFamily", text: { $value: type.text }, heading: { $value: type.heading }, code: { $value: type.code } },
    size: { $type: "dimension", ...Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, { $value: v }])) },
    weight: { $type: "fontWeight", ...Object.fromEntries(Object.entries(type.weights).map(([k, v]) => [k, { $value: v }])) },
    "line-height": { $type: "number", tight: { $value: 1.2 }, snug: { $value: 1.35 }, normal: { $value: 1.5 } },
  }
  const style = (size: string, weight: string, lh: string, family = "text") => ({
    $value: {
      fontFamily: `{font.family.${family}}`,
      fontSize: `{font.size.${size}}`,
      fontWeight: `{font.weight.${weight}}`,
      lineHeight: `{font.line-height.${lh}}`,
      letterSpacing: { value: 0, unit: "px" },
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
  const shadow = {
    $type: "shadow",
    raised: { $value: [layer(1, 2, 0.06), layer(1, 3, 0.1)] },
    overlay: { $value: [layer(8, 24, 0.16), layer(2, 6, 0.08)] },
  }

  // Motion: speed 0 turns animation off
  const ms = (base: number) => ({ $value: { value: motion.speed === 0 ? 0 : Math.round(base / motion.speed), unit: "ms" } })
  const duration = { $type: "duration", instant: ms(0), fast: ms(120), normal: ms(200), slow: ms(320) }
  const easing = { $type: "cubicBezier", standard: { $value: [0.2, 0, 0, 1] }, exit: { $value: [0.4, 0, 1, 1] } }

  const shared: Tree = { color: colorTree, font, text, space: spaceTree, size, radius, shadow, duration, easing }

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
    const stepsOf = (s: Scale) => (s === "neutral" ? NEUTRAL_STEPS : CHROMATIC_STEPS) as readonly number[]

    for (const [role, rule] of Object.entries(ROLES[mode]) as Array<[string, RoleRule]>) {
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
      if (!rule.against || !rule.min) {
        resolved.set(role, rule.ref)
        continue
      }
      // Walk the scale from the preferred step until every requirement is met,
      // trying the direction away from the background first.
      const [s, preferred] = rule.ref
      const steps = stepsOf(s)
      const bg = rgbOf(rule.against)
      const min = minOf(rule.min)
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
      if (i === -1) {
        const why = rule.carriesText ? ` while carrying ${textMin}:1 text` : ""
        throw new ThemeError(`${mode}: "${role}" cannot reach ${min}:1 against "${rule.against}"${why} on the ${s} scale`)
      }
      const ratio = contrast(at(i), bg)
      resolved.set(role, [s, steps[i]!])
      const check: ContrastCheck = { mode, role, against: rule.against, ratio: round(ratio, 2), min }
      if (steps[i] !== preferred) check.movedFrom = preferred
      checks.push(check)
    }

    const tree: Tree = { color: { $type: "color" } }
    for (const [role, ref] of resolved) {
      const value = ref === "alpha" ? (mode === "dark" ? "{color.scrim-strong}" : "{color.scrim}") : `{color.${ref[0]}.${ref[1]}}`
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
