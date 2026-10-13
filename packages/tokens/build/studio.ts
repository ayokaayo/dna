/**
 * Live theming for the gallery Themes tab: theme parameters in, CSS out, through
 * the same generator, resolver and emitter as the build. Browser-safe.
 */
import { themeBlock } from "./css.ts"
import { flatten, resolveAll, type ResolvedToken } from "./dtcg.ts"
import { generateTheme, type GeneratedTheme } from "./theme/generate.ts"
import type { ThemeParamsInput } from "./theme/schema.ts"

export { ThemeError } from "./theme/generate.ts"
export { ICON_WEIGHTS, PALETTE, ThemeParams, type IconWeight, type ThemeParamsInput } from "./theme/schema.ts"

export interface LiveTheme {
  generated: GeneratedTheme
  /** CSS scoped to data-dna-theme="<scope>", with the same dark-mode rules as the build. */
  css: string
  /** Resolved tokens, in the same shape as a theme in generated/resolved.json. */
  shared: ResolvedToken[]
  modes: Record<"light" | "dark", ResolvedToken[]>
}

/** Throws ThemeError when the parameters cannot make a readable theme. */
export function compileLive(params: ThemeParamsInput, scope: string): LiveTheme {
  const generated = generateTheme(params)
  const shared = flatten(generated.shared, "live/shared")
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
  return { generated, css, shared: resolvedShared, modes: resolvedModes }
}
