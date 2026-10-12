/**
 * Colour maths for the theme generator: OKLCH to sRGB with gamut mapping,
 * and WCAG 2 contrast. Pure functions, no Node APIs, so the same code runs in
 * the build and in the gallery Themes tab.
 */

export interface Oklch {
  l: number
  c: number
  h: number
}

export interface Srgb {
  r: number
  g: number
  b: number
}

function oklchToLinear({ l, c, h }: Oklch): Srgb {
  const hr = (h * Math.PI) / 180
  const a = c * Math.cos(hr)
  const b = c * Math.sin(hr)
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return {
    r: 4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    g: -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    b: -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  }
}

const inGamut = (c: Srgb, eps = 1e-6) =>
  [c.r, c.g, c.b].every((v) => v >= -eps && v <= 1 + eps)

const encode = (v: number) => {
  const x = Math.min(1, Math.max(0, v))
  return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
}

/** Converts to sRGB, reducing chroma (keeping lightness and hue) until the colour fits the gamut. */
export function toSrgb(color: Oklch): Srgb {
  let lin = oklchToLinear(color)
  if (!inGamut(lin)) {
    let lo = 0
    let hi = color.c
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2
      if (inGamut(oklchToLinear({ ...color, c: mid }))) lo = mid
      else hi = mid
    }
    lin = oklchToLinear({ ...color, c: lo })
  }
  return { r: encode(lin.r), g: encode(lin.g), b: encode(lin.b) }
}

export function toHex({ r, g, b }: Srgb): string {
  return "#" + [r, g, b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")
}

function luminance({ r, g, b }: Srgb): number {
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  // Quantise to 8 bits first so the ratio matches what a checker sees on the rendered hex.
  const q = (v: number) => Math.round(v * 255) / 255
  return 0.2126 * lin(q(r)) + 0.7152 * lin(q(g)) + 0.0722 * lin(q(b))
}

/** WCAG 2.x contrast ratio, 1 to 21. */
export function contrast(a: Srgb, b: Srgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

const decode = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)

/** Parses #rrggbb into OKLCH. */
export function fromHex(hex: string): Oklch {
  const n = Number.parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => decode(v / 255)) as [number, number, number]
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_
  const h = (Math.atan2(B, A) * 180) / Math.PI
  return { l: L, c: Math.hypot(A, B), h: h < 0 ? h + 360 : h }
}
