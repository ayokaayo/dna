import { SpinnerContract, type InputPropsOf } from "@dna/contracts"
import { ProgressBar } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { fgColor } from "../lib/text.ts"

export type SpinnerProps = InputPropsOf<typeof SpinnerContract>

const size = { sm: "size-icon-sm", md: "size-icon-md", lg: "size-icon-lg" } as const

/**
 * The drawing alone: a faint ring with a quarter arc that turns. It takes the
 * current text colour, so a Button can use it in place of an icon.
 */
export function SpinnerGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={`motion-spin shrink-0 ${className}`}>
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2.5" opacity="0.2" />
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2.5" strokeDasharray="15 45" />
    </svg>
  )
}

export function Spinner(props: SpinnerProps) {
  const p = parseProps(SpinnerContract, props)
  return (
    <ProgressBar isIndeterminate aria-label={p.label} className={`inline-flex ${fgColor[p.color]}`} data-dna="Spinner">
      <SpinnerGlyph className={size[p.size]} />
    </ProgressBar>
  )
}
