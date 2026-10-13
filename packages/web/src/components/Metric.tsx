import { MetricContract, type InputPropsOf } from "@dna/contracts"
import { parseProps } from "../lib/contract.ts"
import { ICONS } from "./Icon.tsx"

export type MetricProps = InputPropsOf<typeof MetricContract>

const TREND = { up: { icon: "arrow-up", word: "up" }, down: { icon: "arrow-down", word: "down" }, flat: { icon: "minus", word: "no change" } } as const
const SENTIMENT = { positive: "text-fg-success", negative: "text-fg-danger", neutral: "text-fg-muted" } as const

/** One number with its name and how it moved. The change says its direction in words, not only by arrow and colour. */
export function Metric(props: MetricProps) {
  const p = parseProps(MetricContract, props)
  const Arrow = p.change ? ICONS[TREND[p.change.direction].icon] : null
  return (
    <div
      className={`metric flex flex-col gap-2xs min-w-none text-fg-default ${p.boxed ? "p-md bg-bg-surface stroke border-border-default rounded-md" : ""}`}
      data-dna="Metric"
    >
      <p className="font-text text-label-md text-fg-muted">{p.label}</p>
      <p className="metric-value font-heading text-display-md tabular-nums">{p.value}</p>
      {p.change && Arrow && (
        <p className={`inline-flex items-center gap-2xs font-text text-label-sm tabular-nums ${SENTIMENT[p.change.sentiment]}`}>
          <Arrow aria-hidden className="size-icon-sm shrink-0" size="1em" />
          <span className="sr-only">{`${TREND[p.change.direction].word}, `}</span>
          {p.change.label}
        </p>
      )}
    </div>
  )
}
