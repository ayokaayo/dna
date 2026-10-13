import { View } from "react-native"
import { ICONS } from "../components/Icon.tsx"
import { SpinnerGlyph } from "../components/Spinner.tsx"
import { useTheme } from "../theme.tsx"

export type WorkState = "pending" | "running" | "done" | "failed" | "skipped" | "error" | "denied"

/** The words a work state is spoken as, as on @dna/web. */
export const STATE_WORDS: Record<WorkState, string> = {
  pending: "To do", running: "Running", done: "Done", failed: "Failed", skipped: "Skipped", error: "Failed", denied: "Denied",
}

/** The mark before a step or tool call, as on @dna/web: ring, spinner, check, cross or dash. Drawn only. */
export function StateMark({ state }: { state: WorkState }) {
  const { tokens, color } = useTheme()
  const size = tokens.iconSize.sm
  if (state === "running") return <SpinnerGlyph size={size} color={color.fg.muted} />
  if (state === "pending") {
    return <View aria-hidden style={{ width: size, height: size, borderRadius: size, borderWidth: tokens.borderWidth.default, borderColor: color.border.control }} />
  }
  const glyph = { done: "check-circle", failed: "x-circle", error: "x-circle", denied: "x-circle", skipped: "minus" } as const
  const tone = { done: color.fg.success, failed: color.fg.danger, error: color.fg.danger, denied: color.fg.muted, skipped: color.fg.subtle }
  const Glyph = ICONS[glyph[state]]
  return (
    <View aria-hidden>
      <Glyph size={size} color={tone[state]} />
    </View>
  )
}

export const paragraphs = (text: string) => text.split(/\n\s*\n/).filter((s) => s.trim() !== "")

/** A box drawn the same way by every agent request: surface, one stroke, the theme's radius. */
export function useBox(edge?: string) {
  const { tokens, color } = useTheme()
  return {
    padding: tokens.space.md,
    backgroundColor: color.bg.surface,
    borderWidth: tokens.borderWidth.default,
    borderColor: edge ?? color.border.default,
    borderRadius: tokens.radius.md,
    minWidth: 0,
  }
}
