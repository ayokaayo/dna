import { SpinnerGlyph } from "../components/Spinner.tsx"
import { ICONS } from "../components/Icon.tsx"

export type WorkState = "pending" | "running" | "done" | "failed" | "skipped" | "error" | "denied"

/** The words a work state is spoken as, since its mark never carries it alone. */
export const STATE_WORDS: Record<WorkState, string> = {
  pending: "To do", running: "Running", done: "Done", failed: "Failed", skipped: "Skipped", error: "Failed", denied: "Denied",
}

/**
 * The mark before a step or tool call: a hollow ring to do, a spinner running, a check done, a cross failed, a
 * dash skipped. Drawn only; the state's word goes beside it for screen readers.
 */
export function StateMark({ state }: { state: WorkState }) {
  if (state === "running") return <SpinnerGlyph className="size-icon-sm text-fg-muted" />
  if (state === "pending") return <span aria-hidden className="block size-icon-sm shrink-0 rounded-full stroke border-border-control" />
  const glyph = { done: "check-circle", failed: "x-circle", error: "x-circle", denied: "x-circle", skipped: "minus" } as const
  const tone = { done: "text-fg-success", failed: "text-fg-danger", error: "text-fg-danger", denied: "text-fg-muted", skipped: "text-fg-subtle" } as const
  const Glyph = ICONS[glyph[state]]
  return <Glyph aria-hidden className={`size-icon-sm shrink-0 ${tone[state]}`} size="1em" />
}

/** A blank line starts a paragraph; single line breaks stay. */
export const paragraphs = (text: string) => text.split(/\n\s*\n/).filter((s) => s.trim() !== "")
