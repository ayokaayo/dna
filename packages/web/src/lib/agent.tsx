import type { IconNameValue } from "@dna/contracts"
import type { ReactNode } from "react"
import { Button as AriaButton, ToggleButton } from "react-aria-components"
import { button } from "../components/Button.tsx"
import { ICONS, LineIcons } from "../components/Icon.tsx"
import { SpinnerGlyph } from "../components/Spinner.tsx"
import { textStyle } from "./text.ts"

export type WorkState = "pending" | "running" | "done" | "failed" | "skipped" | "error" | "denied"

/** The words a work state is spoken as, since its mark never carries it alone. */
export const STATE_WORDS: Record<WorkState, string> = {
  pending: "To do", running: "Running", done: "Done", failed: "Failed", skipped: "Skipped", error: "Failed", denied: "Denied",
}

/**
 * The mark before a step or tool call: a hollow ring to do, a spinner running, a check done, a cross failed, a
 * dash skipped. Drawn only, in line form so every state has the same weight; the state's word goes beside it for
 * screen readers.
 */
export function StateMark({ state }: { state: WorkState }) {
  if (state === "running") return <SpinnerGlyph className="size-icon-sm text-fg-muted" />
  if (state === "pending") return <span aria-hidden className="block size-icon-sm shrink-0 rounded-full stroke border-border-control" />
  const glyph = { done: "check-circle", failed: "x-circle", error: "x-circle", denied: "x-circle", skipped: "minus" } as const
  const tone = { done: "text-fg-success", failed: "text-fg-danger", error: "text-fg-danger", denied: "text-fg-muted", skipped: "text-fg-subtle" } as const
  const Glyph = ICONS[glyph[state]]
  return (
    <LineIcons>
      <Glyph aria-hidden className={`size-icon-sm shrink-0 ${tone[state]}`} size="1em" />
    </LineIcons>
  )
}

/** A blank line starts a paragraph; single line breaks stay. */
export const paragraphs = (text: string) => text.split(/\n\s*\n/).filter((s) => s.trim() !== "")

/** Half of what a small icon button pads around its glyph, taken back so glyphs line up with the text edge. */
const PULL = {
  start: "-ms-[calc((var(--dna-size-control-sm)-var(--dna-size-icon-md))/2)]",
  end: "-me-[calc((var(--dna-size-control-sm)-var(--dna-size-icon-md))/2)]",
}

/**
 * A run of icon actions under an answer or in a box's corner. Line-form glyphs at the medium icon size, muted until
 * hovered, and pulled back by half the box's padding so the first glyph lines up with the text above it.
 */
export function IconActions({ label, children, align = "start" }: { label: string; children: ReactNode; align?: "start" | "end" }) {
  return (
    <LineIcons>
      <div role="toolbar" aria-label={label} className={`flex items-center gap-3xs ${PULL[align]}`}>
        {children}
      </div>
    </LineIcons>
  )
}

const action = `${button({ variant: "tertiary", size: "sm", iconOnly: true })} icon-action`

/** One icon action: boxless, named for screen readers, its glyph muted until hovered. */
export function IconAction({ label, icon, onPress }: { label: string; icon: IconNameValue; onPress: () => void }) {
  const Glyph = ICONS[icon]
  return (
    <AriaButton aria-label={label} className={action} onPress={onPress}>
      <Glyph aria-hidden className="size-icon-md" size="1em" />
    </AriaButton>
  )
}

/** An icon action that stays on, like a rating: pressed, its glyph darkens and takes the fill form. */
export function IconToggle({ label, icon, isSelected, onChange }: { label: string; icon: IconNameValue; isSelected: boolean; onChange: (on: boolean) => void }) {
  const Glyph = ICONS[icon]
  return (
    <ToggleButton aria-label={label} className={action} isSelected={isSelected} onChange={onChange}>
      <Glyph aria-hidden className="size-icon-md" size="1em" {...(isSelected && { weight: "fill" })} />
    </ToggleButton>
  )
}

/**
 * The box an agent's request sits in (a plan, an approval, a question): one light stroke, no fill, so it reads as
 * part of the answer and only its controls carry weight. Nothing inside draws a second box.
 */
export const requestBox = "flex flex-col gap-md min-w-none p-md stroke border-border-default rounded-md text-fg-default"

/**
 * A request's head: its icon centred on the title's first line, the title and a quiet description, and anything
 * at the end (a badge, a count) centred on that same line.
 */
export function RequestHead({ id, icon, iconClass = "text-fg-muted", title, description, end }: {
  id: string
  icon: IconNameValue
  iconClass?: string
  title: string
  description?: string | undefined
  end?: ReactNode
}) {
  const Glyph = ICONS[icon]
  return (
    <div className="flex items-start gap-xs min-w-none">
      <span aria-hidden className={`flex items-center h-[1lh] shrink-0 ${textStyle["heading.sm"]} ${iconClass}`}>
        <LineIcons>
          <Glyph className="size-icon-md" size="1em" />
        </LineIcons>
      </span>
      <div className="flex flex-col gap-2xs flex-1 min-w-none">
        <p id={id} className={textStyle["heading.sm"]}>{title}</p>
        {description && <p className="font-text text-body-sm text-fg-muted">{description}</p>}
      </div>
      {end && <span className={`flex items-center h-[1lh] shrink-0 ${textStyle["heading.sm"]}`}>{end}</span>}
    </div>
  )
}
