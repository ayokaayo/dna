import { CounterContract, type InputPropsOf } from "@dna/contracts"
import { parseProps } from "../lib/contract.ts"
import { tv } from "../lib/tv.ts"

export type CounterProps = InputPropsOf<typeof CounterContract>

/**
 * surface is for counters sitting on a grey fill (a progress step, an index tray), so the circle always
 * contrasts with what is under it. Components choose it; specs use the contract's tones.
 */
type Tone = CounterProps["tone"] | "surface"

const counter = tv({
  base: "inline-flex items-center justify-center shrink-0 h-(--dna-size-icon-lg) min-w-(--dna-size-icon-lg) px-3xs rounded-full font-text text-label-sm tabular-nums",
  variants: {
    tone: {
      neutral: "bg-bg-neutral text-fg-default",
      surface: "bg-bg-surface text-fg-default",
      accent: "bg-bg-accent text-fg-on-accent",
      danger: "bg-bg-danger text-fg-on-danger",
    },
  },
})

/** The circle alone, for components that show a count: the number is hidden from screen readers, which hear `spoken`. */
export function CounterMark({ value, max = 99, tone = "neutral" }: { value: number; max?: number; tone?: Tone }) {
  return (
    <span aria-hidden className={counter({ tone })} data-counter="">
      {value > max ? `${max}+` : value}
    </span>
  )
}

export function Counter(props: CounterProps) {
  const p = parseProps(CounterContract, props)
  return (
    <span className="inline-flex" data-dna="Counter">
      <CounterMark value={p.value} max={p.max} tone={p.tone} />
      <span className="sr-only">{p.label ? `${p.value} ${p.label}` : String(p.value)}</span>
    </span>
  )
}
