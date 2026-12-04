/**
 * Theme for native components. Native has no CSS variables, so the generated
 * theme object travels through context; components read token values from it
 * by the same names the contracts use.
 */
import { nativeTheme, nativeThemes, type ColorMode, type NativeTheme } from "@dna/tokens/native"
import { createContext, use, type ReactNode } from "react"
import { useColorScheme } from "react-native"

export interface DnaTheme {
  tokens: NativeTheme
  mode: ColorMode
  color: NativeTheme["color"][ColorMode]
}

const ThemeContext = createContext<{ tokens: NativeTheme; mode?: ColorMode }>({ tokens: nativeTheme })

export interface DnaProviderProps {
  /** A theme name from @dna/tokens, or a theme made at runtime (compileLive(...).native). Defaults to the build's default theme. */
  theme?: keyof typeof nativeThemes | NativeTheme
  /** Forces light or dark; follows the device setting when omitted. */
  mode?: ColorMode
  children: ReactNode
}

export function DnaProvider({ theme, mode, children }: DnaProviderProps) {
  const tokens = typeof theme === "string" ? nativeThemes[theme] : (theme ?? nativeTheme)
  return <ThemeContext value={mode ? { tokens, mode } : { tokens }}>{children}</ThemeContext>
}

export function useTheme(): DnaTheme {
  const { tokens, mode: forced } = use(ThemeContext)
  const system = useColorScheme()
  const mode: ColorMode = forced ?? (system === "dark" ? "dark" : "light")
  return { tokens, mode, color: tokens.color[mode] }
}
