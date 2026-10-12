/**
 * CSS emission for resolved tokens. Pure, so the build and the playground
 * produce identical CSS from the same theme.
 */
import type { ResolvedToken } from "./dtcg.ts"

export type Dim = { value: number; unit: string }
export type Color = { colorSpace: string; components: number[]; alpha?: number; hex?: string }
export type Shadow = { color: Color; offsetX: Dim; offsetY: Dim; blur: Dim; spread: Dim }

export const cssVar = (name: string) => `--dna-${name.replaceAll(".", "-")}`
export const dim = (d: Dim) => (d.value === 0 ? "0" : `${d.value}${d.unit}`)

export function rgbParts(c: Color): [number, number, number] {
  return c.components.map((x) => Math.round(x * 255)) as [number, number, number]
}

export function colorCss(c: Color): string {
  const [r, g, b] = rgbParts(c)
  return c.alpha !== undefined && c.alpha < 1 ? `rgb(${r} ${g} ${b} / ${c.alpha})` : (c.hex ?? `rgb(${r} ${g} ${b})`)
}

export function colorNative(c: Color): string {
  const [r, g, b] = rgbParts(c)
  return c.alpha !== undefined && c.alpha < 1 ? `rgba(${r}, ${g}, ${b}, ${c.alpha})` : (c.hex ?? `rgb(${r}, ${g}, ${b})`)
}

export function cssValue(t: ResolvedToken): string {
  const v = t.value as never
  switch (t.type) {
    case "color":
      return colorCss(v)
    case "dimension":
      return dim(v)
    case "duration":
      return `${(v as Dim).value}ms`
    case "cubicBezier":
      return `cubic-bezier(${(v as number[]).join(", ")})`
    case "fontFamily":
      return ([] as string[]).concat(v).map((f) => (f.includes(" ") ? `"${f}"` : f)).join(", ")
    case "shadow":
      return ([] as Shadow[])
        .concat(v)
        .map((s) => `${dim(s.offsetX)} ${dim(s.offsetY)} ${dim(s.blur)} ${dim(s.spread)} ${colorCss(s.color)}`)
        .join(", ")
    case "fontWeight":
    case "number":
      return String(v)
    default:
      throw new Error(`No CSS output for type "${t.type}" (${t.name})`)
  }
}

export function sharedDecls(tokens: ResolvedToken[], indent: string): string[] {
  const lines: string[] = []
  for (const t of tokens) {
    if (t.type === "typography") {
      const v = t.value as Record<string, unknown>
      const base = cssVar(t.name)
      lines.push(`${indent}${base}-font-family: ${cssValue({ ...t, type: "fontFamily", value: v.fontFamily })};`)
      lines.push(`${indent}${base}-font-size: ${dim(v.fontSize as Dim)};`)
      lines.push(`${indent}${base}-font-weight: ${String(v.fontWeight)};`)
      lines.push(`${indent}${base}-line-height: ${String(v.lineHeight)};`)
      lines.push(`${indent}${base}-letter-spacing: ${dim(v.letterSpacing as Dim)};`)
    } else {
      lines.push(`${indent}${cssVar(t.name)}: ${cssValue(t)};`)
    }
  }
  return lines
}

/** Semantic tokens point at primitive variables, so they resolve against whichever theme is in scope. */
export const modeDecls = (tokens: ResolvedToken[], indent: string) =>
  tokens.map((t) => `${indent}${cssVar(t.name)}: ${t.aliasOf ? `var(${cssVar(t.aliasOf)})` : cssValue(t)};`)

