import { BarChartContract, type InputPropsOf } from "@dna/contracts"
import { parseProps } from "../lib/contract.ts"

export type BarChartProps = InputPropsOf<typeof BarChartContract>

const heights = { sm: "bar-chart-sm", md: "bar-chart-md", lg: "bar-chart-lg" } as const
const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })

/**
 * Bars from plain elements: each bar's height is a percentage of the scale, so the chart follows its box. A bar
 * short of its target is hatched in the danger colour with a mark under it. The drawing is hidden from screen
 * readers, which read a table of the same values instead.
 */
export function BarChart(props: BarChartProps) {
  const p = parseProps(BarChartContract, props)
  const top = p.max ?? Math.max(...p.bars.map((b) => Math.max(b.value, b.target ?? 0)), p.target ?? 0, 1)
  const pct = (n: number) => `${Math.min(100, (n / top) * 100)}%`
  const targetOf = (b: (typeof p.bars)[number]) => b.target ?? p.target
  const unit = p.unit ? ` ${p.unit}` : ""
  return (
    <figure aria-label={p.label} className="flex flex-col gap-2xs m-none min-w-none" data-dna="BarChart">
      <div aria-hidden className={`bar-chart relative flex items-end gap-3xs ${heights[p.height]}`}>
        {p.target !== undefined && <span className="bar-chart-target" style={{ bottom: pct(p.target) }} />}
        {p.bars.map((b, i) => {
          const t = targetOf(b)
          const short = t !== undefined && b.value < t
          return (
            <div key={i} className="relative flex flex-col justify-end items-center flex-1 min-w-none h-full">
              {p.showValues && <span className="font-text text-label-sm tabular-nums text-fg-muted">{fmt(b.value)}</span>}
              <span className="bar-chart-bar w-full" data-short={short ? "" : undefined} style={{ height: pct(b.value) }} />
              {b.target !== undefined && <span className="bar-chart-tick" style={{ bottom: pct(b.target) }} />}
            </div>
          )
        })}
      </div>
      {(p.showLabels || p.bars.some((b) => b.value < (targetOf(b) ?? -Infinity))) && (
        <div aria-hidden className="flex gap-3xs">
          {p.bars.map((b, i) => {
            const t = targetOf(b)
            const short = t !== undefined && b.value < t
            return (
              <span key={i} className="flex flex-col items-center flex-1 min-w-none font-text text-label-sm tabular-nums text-fg-muted">
                {p.showLabels && <span className="truncate max-w-full">{b.label}</span>}
                {short && <span className="bar-chart-short-mark" />}
              </span>
            )
          })}
        </div>
      )}
      <table className="sr-only">
        <thead>
          <tr>
            <th scope="col">Label</th>
            <th scope="col">Value</th>
            {p.bars.some((b) => targetOf(b) !== undefined) && <th scope="col">Target</th>}
          </tr>
        </thead>
        <tbody>
          {p.bars.map((b, i) => {
            const t = targetOf(b)
            return (
              <tr key={i}>
                <th scope="row">{b.label}</th>
                <td>{`${fmt(b.value)}${unit}${t !== undefined && b.value < t ? `, ${fmt(t - b.value)} short` : ""}`}</td>
                {p.bars.some((x) => targetOf(x) !== undefined) && <td>{t === undefined ? "" : `${fmt(t)}${unit}`}</td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </figure>
  )
}
