/**
 * Colour maths for the theme generator: OKLCH to sRGB with gamut mapping,
 * and WCAG 2 contrast. Pure functions, no Node APIs, so the same code runs in
 * the build and in the browser playground.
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
