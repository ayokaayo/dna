/**
 * Live theming, for the gallery Themes tab and for themes an agent mints:
 * theme parameters in, CSS and a native theme out, through the same generator,
 * resolver and emitters as the build. Browser-safe.
 */
import type { NativeTheme } from "../generated/native.ts"
import breakpoint from "../src/system/breakpoint.tokens.json" with { type: "json" }
import layer from "../src/system/layer.tokens.json" with { type: "json" }
import { themeBlock } from "./css.ts"
import { flatten, resolveAll, type ResolvedToken } from "./dtcg.ts"
import { nativeTheme } from "./native.ts"
import { z } from "zod"
import { generateTheme, ThemeError, type ContrastCheck, type GeneratedTheme } from "./theme/generate.ts"
import { ThemeParams, type ThemeParamsInput } from "./theme/schema.ts"

export { ThemeError, type ContrastCheck } from "./theme/generate.ts"
export { ICON_WEIGHTS, PALETTE, ThemeParams, type IconWeight, type ThemeParamsInput } from "./theme/schema.ts"

export interface LiveTheme {
  generated: GeneratedTheme
  /** CSS scoped to data-dna-theme="<scope>", with the same dark-mode rules as the build. */
  css: string
  /** Resolved tokens, in the same shape as a theme in generated/resolved.json. */
  shared: ResolvedToken[]
  modes: Record<"light" | "dark", ResolvedToken[]>
  /** The theme for @dna/native's DnaProvider. */
  native: NativeTheme
}

/** Theme-independent tokens, as the build adds them from src/system. */
const system = [...flatten(breakpoint, "system/breakpoint.tokens.json"), ...flatten(layer, "system/layer.tokens.json")]

/** Throws ThemeError when the parameters cannot make a readable theme. */
export function compileLive(params: ThemeParamsInput, scope: string): LiveTheme {
  const generated = generateTheme(params)
  const shared = [...system, ...flatten(generated.shared, "live/shared")]
  const modes = {
    light: flatten(generated.modes.light, "live/light"),
    dark: flatten(generated.modes.dark, "live/dark"),
  }
  const resolvedShared = resolveAll(shared, shared)
  const resolvedModes = {
    light: resolveAll(modes.light, [...shared, ...modes.light]),
    dark: resolveAll(modes.dark, [...shared, ...modes.dark]),
  }
  const css = themeBlock(scope, resolvedShared, resolvedModes).join("\n")
  // The generated type is the build's, which a runtime theme matches by construction.
  const native = nativeTheme(resolvedShared, resolvedModes, generated.params.icons.weight) as NativeTheme
  return { generated, css, shared: resolvedShared, modes: resolvedModes, native }
}

/** A problem with theme parameters, at a JSON path like a screen spec's issues. */
export interface ThemeIssue {
  path: string
  message: string
}

export type ThemeCheck =
  | { ok: true; theme: LiveTheme; contrast: { checks: number; adjusted: ContrastCheck[] } }
  | { ok: false; issues: ThemeIssue[] }

const jsonPath = (path: PropertyKey[]) => "$" + path.map((k) => (typeof k === "number" ? `[${k}]` : `.${String(k)}`)).join("")

/**
 * Checks theme parameters and, when they hold, makes the theme. Issues say what is out of range by path; a theme
 * the generator can't make readable comes back as one issue at the root with its reason. Every text role in the
 * result met the theme's minimum contrast in both modes; `adjusted` lists the roles moved off their preferred step
 * to get there.
 */
export function checkTheme(params: unknown): ThemeCheck {
  const parsed = ThemeParams.safeParse(params)
  if (!parsed.success) return { ok: false, issues: parsed.error.issues.map((i) => ({ path: jsonPath(i.path), message: i.message })) }
  try {
    const theme = compileLive(params as ThemeParamsInput, parsed.data.name)
    const checks = theme.generated.contrast
    return { ok: true, theme, contrast: { checks: checks.length, adjusted: checks.filter((c) => c.movedFrom !== undefined) } }
  } catch (e) {
    if (e instanceof ThemeError) return { ok: false, issues: [{ path: "$", message: e.message }] }
    throw e
  }
}

/** The theme parameters as JSON Schema, with what each one does: what an agent reads to mint a theme. */
export const themeJsonSchema = () => z.toJSONSchema(ThemeParams, { io: "input" })

/**
 * A theme as files for use anywhere, by path: the parameters, theme.css scoped to data-dna-theme="<name>", DTCG
 * token files for design tools, native.json for DnaProvider's theme prop, and the contrast report.
 */
export function themeFiles(theme: LiveTheme): Record<string, string> {
  const json = (data: unknown) => JSON.stringify(data, null, 2) + "\n"
  const { name, params } = theme.generated
  return {
    [`${name}.theme.json`]: json(params),
    "theme.css": `/* Theme "${name}", made from ${name}.theme.json. Scope: data-dna-theme="${name}". */\n${theme.css}\n`,
    "tokens/shared.tokens.json": json(theme.generated.shared),
    "tokens/color.light.tokens.json": json(theme.generated.modes.light),
    "tokens/color.dark.tokens.json": json(theme.generated.modes.dark),
    "native.json": json(theme.native),
    "contrast.json": json(theme.generated.contrast),
  }
}
