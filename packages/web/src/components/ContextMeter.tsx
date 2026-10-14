import { ContextMeterContract, contextLevel, formatTokens, type ContextLevel, type InputPropsOf } from "@dna/contracts"
import type { ComponentProps } from "react"
import { parseProps } from "../lib/contract.ts"
import { Button } from "./Button.tsx"

export type ContextMeterProps = InputPropsOf<typeof ContextMeterContract> & { onAction?: () => void }

const fill: Record<ContextLevel, string> = { ok: "bg-fg-default", warning: "bg-fg-warning", danger: "bg-fg-danger" }
const ink: Record<ContextLevel, string> = { ok: "text-fg-default", warning: "text-fg-warning", danger: "text-fg-danger" }
const WARNING: Record<Exclude<ContextLevel, "ok">, string> = {
  warning: "Filling up. The agent may soon forget the start of the chat.",
  danger: "Nearly full. The agent will forget the start of the chat.",
}

/**
 * A plain role="meter". React Aria's Meter adds "progressbar" as a fallback role, which axe then rejects the value
 * attributes on, and every browser that ships ARIA 1.2 knows meter.
 */
function Meter({ value, valueLabel, ...rest }: { value: number; valueLabel: string } & ComponentProps<"div">) {
  return <div role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-valuetext={valueLabel} {...rest} />
}

/** The share as a ring: a quiet track, and an arc from twelve o'clock in the level's colour. */
function Ring({ share, level }: { share: number; level: ContextLevel }) {
  const r = 7
  const c = 2 * Math.PI * r
  return (
    <svg aria-hidden viewBox="0 0 18 18" className={`size-icon-md shrink-0 -rotate-90 ${ink[level]}`}>
      <circle cx="9" cy="9" r={r} fill="none" strokeWidth="2.5" className="stroke-border-default" />
      <circle cx="9" cy="9" r={r} fill="none" strokeWidth="2.5" stroke="currentColor" strokeLinecap="round" strokeDasharray={`${share * c} ${c}`} />
    </svg>
  )
}

/**
 * How much of the model's context is used. Compact: a ring and a percentage, for a composer's toolbar. Full: the
 * count over a bar, what fills it, and past the warning level a sentence and a way to free space.
 */
export function ContextMeter(props: ContextMeterProps) {
  const p = parseProps(ContextMeterContract, props)
  const share = Math.min(p.used / p.limit, 1)
  const percent = Math.round(share * 100)
  const level = contextLevel(p.used, p.limit)
  const count = `${formatTokens(p.used)} of ${formatTokens(p.limit)} tokens`
  const valueLabel = `${count}, ${percent}%`
  if (p.variant === "compact") {
    return (
      <Meter
        value={percent}
        aria-label={p.label}
        // Compact has no sentence beside it, so its warning is spoken with the value.
        valueLabel={level === "ok" ? valueLabel : `${valueLabel}. ${WARNING[level]}`}
        className="inline-flex items-center gap-2xs font-text text-label-sm text-fg-muted tabular-nums" data-dna="ContextMeter">
        <Ring share={share} level={level} />
        <span aria-hidden className={level === "ok" ? "" : ink[level]}>{percent}%</span>
      </Meter>
    )
  }
  return (
    <div className="flex flex-col gap-sm min-w-none" data-dna="ContextMeter">
      <Meter value={percent} aria-label={p.label} valueLabel={valueLabel} className="flex flex-col gap-xs min-w-none">
        <span aria-hidden className="flex items-baseline justify-between gap-sm font-text text-label-md">
          <span className="text-fg-default">{p.label}</span>
          <span className="text-fg-muted tabular-nums">
            {formatTokens(p.used)} / {formatTokens(p.limit)} · <span className={level === "ok" ? "" : ink[level]}>{percent}%</span>
          </span>
        </span>
        <span aria-hidden className="block h-2xs rounded-full bg-bg-neutral overflow-hidden">
          <span className={`block h-full rounded-full ${fill[level]}`} style={{ width: `${share * 100}%` }} />
        </span>
      </Meter>
      {p.breakdown && p.breakdown.length > 0 && (
        <dl className="flex flex-col gap-3xs font-text text-label-sm">
          {p.breakdown.map((b) => (
            <div key={b.label} className="flex justify-between gap-sm">
              <dt className="text-fg-muted">{b.label}</dt>
              <dd className="text-fg-default tabular-nums">{formatTokens(b.tokens)}</dd>
            </div>
          ))}
        </dl>
      )}
      {level !== "ok" && (
        <div className="flex flex-col items-start gap-xs">
          <p className={`font-text text-body-sm ${ink[level]}`}>{WARNING[level]}</p>
          {p.actionLabel && <Button label={p.actionLabel} variant="secondary" size="sm" onPress={() => props.onAction?.()} />}
        </div>
      )}
    </div>
  )
}
