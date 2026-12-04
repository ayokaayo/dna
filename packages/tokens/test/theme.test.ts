import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { contrast, fromHex, toHex, toSrgb } from "../build/theme/color.ts"
import { generateTheme, harmonise, PALETTE_BASE } from "../build/theme/generate.ts"
import type { ThemeParamsInput } from "../build/theme/schema.ts"

const zero = JSON.parse(readFileSync(new URL("../src/themes/zero.theme.json", import.meta.url), "utf8")) as ThemeParamsInput

/** Deterministic pseudo-random numbers so failures reproduce. */
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32)
}

const leafNames = (tree: unknown, prefix = ""): string[] =>
  Object.entries(tree as Record<string, unknown>).flatMap(([k, v]) =>
    k.startsWith("$") ? [] : v && typeof v === "object" && "$value" in v ? [prefix + k] : leafNames(v, `${prefix}${k}.`),
  )

describe("colour maths", () => {
  it("matches WCAG reference ratios", () => {
    const white = { r: 1, g: 1, b: 1 }
    const black = { r: 0, g: 0, b: 0 }
    expect(contrast(white, black)).toBeCloseTo(21, 5)
    expect(contrast(white, white)).toBeCloseTo(1, 5)
  })

  it("maps out-of-gamut colours into sRGB", () => {
    const c = toSrgb({ l: 0.6, c: 0.37, h: 140 })
    for (const v of [c.r, c.g, c.b]) expect(v).toBeGreaterThanOrEqual(0)
    for (const v of [c.r, c.g, c.b]) expect(v).toBeLessThanOrEqual(1)
  })
})

describe("theme generator", () => {
  it("generates theme zero with every contrast check met", () => {
    const theme = generateTheme(zero)
    expect(theme.contrast.length).toBeGreaterThan(20)
    for (const c of theme.contrast) expect(c.ratio).toBeGreaterThanOrEqual(c.min)
  })

  it("keeps every random theme readable and structurally identical to theme zero", () => {
    const next = rng(42)
    const base = generateTheme(zero)
    const names = leafNames(base.shared).concat(leafNames(base.modes.light)).sort()
    for (let i = 0; i < 200; i++) {
      const theme = generateTheme({
        ...zero,
        name: `random-${i}`,
        color: {
          neutralHue: next() * 360,
          neutralChroma: next() * 0.03,
          master: next() < 0.2 ? null : `#${Math.floor(next() * 0xffffff).toString(16).padStart(6, "0")}`,
          harmony: next(),
          vividness: next() * 1.5,
          minContrast: 4.5,
          accent: next() < 0.5 ? "brand" : "neutral",
          text: next() < 0.5 ? "crisp" : "soft",
          strokes: (["soft", "minimum", "strong"] as const)[Math.floor(next() * 3)]!,
        },
        type: { ...zero.type, baseSize: 13 + Math.round(next() * 5), ratio: 1.1 + next() * 0.3 },
        space: { base: 2 + Math.round(next() * 6), density: 0.8 + next() * 0.5 },
        shape: { radius: Math.round(next() * 16), depth: next(), stroke: 1 + Math.floor(next() * 3) },
        motion: { speed: next() * 2 },
      })
      for (const c of theme.contrast) expect(c.ratio, `${theme.name} ${c.mode} ${c.role}`).toBeGreaterThanOrEqual(c.min)
      expect(leafNames(theme.shared).concat(leafNames(theme.modes.light)).sort()).toEqual(names)
    }
  })

  it("proves subtle text as text, on the field it sits on, in both modes", () => {
    const theme = generateTheme(zero)
    for (const mode of ["light", "dark"] as const) {
      const check = theme.contrast.find((c) => c.mode === mode && c.role === "fg.subtle")!
      expect(check.against).toBe("bg.field")
      expect(check.min).toBe(4.5)
      expect(check.ratio).toBeGreaterThanOrEqual(4.5)
    }
  })

  it("refuses a text minimum below AA", () => {
    expect(() => generateTheme({ ...zero, color: { ...zero.color, minContrast: 3 } })).toThrow()
  })

  it("meets a stricter AAA target by moving roles along their scales", () => {
    const theme = generateTheme({ ...zero, color: { ...zero.color, minContrast: 7 } })
    for (const c of theme.contrast.filter((x) => x.min === 7)) expect(c.ratio).toBeGreaterThanOrEqual(7)
  })

  it("fails loudly when an override breaks contrast", () => {
    expect(() => generateTheme({ ...zero, overrides: { "color.fg.muted@light": "{color.neutral.200}" } })).toThrow(
      /below 4.5:1/,
    )
  })

  it("applies overrides and rejects ones that name nothing", () => {
    const theme = generateTheme({
      ...zero,
      overrides: { "radius.md": { value: 2, unit: "px" }, "color.bg.accent@dark": "{color.brand.400}" },
    })
    expect((theme.shared.radius as Record<string, { $value: unknown }>).md!.$value).toEqual({ value: 2, unit: "px" })
    const darkBg = (theme.modes.dark.color as Record<string, Record<string, { $value: unknown }>>).bg!
    expect(darkBg.accent!.$value).toBe("{color.brand.400}")
    expect(() => generateTheme({ ...zero, overrides: { "radius.huge": 1 } })).toThrow(/does not name/)
  })

  it("keeps neutral fills distinct from raised panels in both modes, so hovers show inside dialogs", () => {
    const theme = generateTheme(zero)
    for (const mode of ["light", "dark"] as const) {
      const bg = (theme.modes[mode].color as Record<string, Record<string, { $value: unknown }>>).bg!
      expect(bg.neutral!.$value, mode).not.toEqual(bg.raised!.$value)
    }
  })

  it("turns motion off at speed 0 and shadows off at depth 0", () => {
    const theme = generateTheme({ ...zero, motion: { speed: 0 }, shape: { radius: 4, depth: 0 } })
    const d = theme.shared.duration as Record<string, { $value: { value: number } }>
    expect(d.slow!.$value.value).toBe(0)
    const s = theme.shared.shadow as Record<string, { $value: Array<{ color: { alpha: number } }> }>
    expect(s.overlay!.$value.every((l) => l.color.alpha === 0)).toBe(true)
  })

  it("rejects out-of-range parameters", () => {
    expect(() => generateTheme({ ...zero, space: { base: 50 } })).toThrow()
  })
})

describe("macro controls", () => {
  const role = (theme: ReturnType<typeof generateTheme>, mode: "light" | "dark", path: string) =>
    path.split(".").reduce<unknown>((n, k) => (n as Record<string, unknown>)[k], theme.modes[mode].color) as { $value: string }
  const brand = { ...zero, color: { ...zero.color, master: "#2f6fde" } }

  it("puts the accent on the master colour or on grey, and stays grey without a master", () => {
    expect(role(generateTheme({ ...brand, color: { ...brand.color, accent: "brand" } }), "light", "bg.accent").$value).toMatch(/^\{color\.brand\./)
    expect(role(generateTheme({ ...brand, color: { ...brand.color, accent: "neutral" } }), "light", "bg.accent").$value).toBe("{color.neutral.600}")
    expect(role(generateTheme({ ...zero, color: { ...zero.color, master: null, accent: "brand" } }), "light", "bg.accent").$value).toMatch(/^\{color\.neutral\./)
  })

  it("reaches near-black on focus with a grey accent, as theme zero does", () => {
    const theme = generateTheme(zero)
    expect(role(theme, "light", "bg.accent-focus").$value).toBe("{color.neutral.900}")
    expect(role(theme, "dark", "bg.accent-focus").$value).toBe("{color.neutral.50}")
  })

  it("softens text and darkens strokes on request", () => {
    const crisp = generateTheme({ ...zero, color: { ...zero.color, text: "crisp", strokes: "minimum" } })
    const soft = generateTheme({ ...zero, color: { ...zero.color, text: "soft", strokes: "strong" } })
    expect(role(crisp, "light", "fg.default").$value).toBe("{color.neutral.900}")
    expect(role(soft, "light", "fg.default").$value).toBe("{color.neutral.800}")
    expect(role(crisp, "light", "border.control").$value).toBe("{color.neutral.450}")
    expect(role(soft, "light", "border.control").$value).toBe("{color.neutral.600}")
  })

  it("soft strokes rest as a hairline on a grey field, and still reach 3:1 on hover and focus", () => {
    const soft = generateTheme({ ...zero, color: { ...zero.color, strokes: "soft" } })
    expect(role(soft, "light", "border.control").$value).toBe("{color.neutral.300}")
    expect(role(soft, "light", "bg.field").$value).toBe("{color.neutral.100}")
    for (const mode of ["light", "dark"] as const) {
      const hover = soft.contrast.find((c) => c.mode === mode && c.role === "border.control-hover")!
      const focus = soft.contrast.find((c) => c.mode === mode && c.role === "border.focus")!
      expect(hover.ratio).toBeGreaterThanOrEqual(3)
      expect(focus.ratio).toBeGreaterThanOrEqual(3)
    }
  })

  it("tracks headings by the theme's tracking and leaves body text alone", () => {
    const text = (t: ReturnType<typeof generateTheme>) => t.shared.text as Record<string, Record<string, { $value: { letterSpacing: { value: number } } }>>
    const tight = generateTheme({ ...zero, type: { ...zero.type, tracking: -0.02 } })
    expect(text(tight).heading!.lg!.$value.letterSpacing.value).toBeLessThan(0)
    expect(text(tight).body!.md!.$value.letterSpacing.value).toBe(0)
    expect(text(generateTheme({ ...zero, type: { ...zero.type, tracking: 0 } })).heading!.lg!.$value.letterSpacing.value).toBe(0)
  })

  it("sets the stroke width and thickens it by one for focus", () => {
    const w = (n: 1 | 2 | 3) => (generateTheme({ ...zero, shape: { ...zero.shape, stroke: n } }).shared.border as Record<string, Record<string, { $value: { value: number } }>>).width!
    expect(w(1).default!.$value.value).toBe(1)
    expect(w(3).default!.$value.value).toBe(3)
    expect(w(3).focus!.$value.value).toBe(4)
  })
})

describe("master colour", () => {
  const sage = "#9caf88"
  const step = (theme: ReturnType<typeof generateTheme>, scale: string, n: number) =>
    ((theme.shared.color as Record<string, Record<string, { $value: { hex: string } }>>)[scale]![String(n)]!.$value.hex)

  it("round-trips hex through OKLCH", () => {
    for (const hex of ["#9caf88", "#ff0000", "#123456", "#ffffff"]) expect(toHex(toSrgb(fromHex(hex)))).toBe(hex)
  })

  it("puts the exact master colour in the brand scale", () => {
    const theme = generateTheme({ ...zero, color: { ...zero.color, master: sage } })
    const brand = Object.values((theme.shared.color as Record<string, Record<string, { $value: { hex: string } }>>).brand!)
    expect(brand.map((t) => t.$value.hex)).toContain(sage)
  })

  it("mutes the palette for a muted master and leaves it alone at harmony 0", () => {
    const plain = generateTheme(zero)
    const muted = generateTheme({ ...zero, color: { ...zero.color, master: sage, harmony: 1 } })
    const off = generateTheme({ ...zero, color: { ...zero.color, master: sage, harmony: 0 } })
    const chroma = (hex: string) => fromHex(hex).c
    for (const name of Object.keys(PALETTE_BASE)) {
      expect(chroma(step(muted, name, 400))).toBeLessThan(chroma(step(plain, name, 400)))
      expect(step(off, name, 400)).toBe(step(plain, name, 400))
    }
  })

  it("never turns a hue more than 15 degrees", () => {
    for (const h of [0, 90, 180, 270]) {
      const out = harmonise(PALETTE_BASE.red, { l: 0.6, c: 0.2, h }, 1)
      expect(Math.abs(((out.h - PALETTE_BASE.red.h + 540) % 360) - 180)).toBeLessThanOrEqual(15)
    }
  })
})

describe("generated CSS", () => {
  const css = readFileSync(new URL("../generated/tokens.css", import.meta.url), "utf8")
  it("puts the default theme first, so scoped themes (same specificity) override it", () => {
    const first = css.indexOf("[data-dna-theme=")
    expect(css.slice(first - 8, first)).toContain(":root, ")
  })
  it("lets a scoped theme on the root element follow the OS dark setting", () => {
    expect(css).toMatch(/:root\[data-dna-theme="zero"\]:not\(\[data-theme\]\)/)
  })
})

describe("Tailwind theme", () => {
  it("writes breakpoints as values, since media queries can't read variables", () => {
    const css = readFileSync(new URL("../generated/theme.css", import.meta.url), "utf8")
    const breakpoints = css.match(/--breakpoint-[a-z]+: [^;]+;/g) ?? []
    expect(breakpoints.length).toBeGreaterThan(0)
    for (const line of breakpoints) expect(line).toMatch(/: \d+px;$/)
  })
})
