import { SparklineContract, type InputPropsOf } from "@dna/contracts"
import { useId } from "react"
import { parseProps } from "../lib/contract.ts"

export type SparklineProps = InputPropsOf<typeof SparklineContract>

/** The drawing's coordinate box. The SVG stretches to its element; strokes keep their width (non-scaling). */
const W = 100
const H = 24
const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })

/** A trend as one line in an inline SVG: the last point marked, an optional dashed target. */
export function Sparkline(props: SparklineProps) {
  const p = parseProps(SparklineContract, props)
  const descId = useId()
  const lo = p.min ?? Math.min(...p.values, p.target ?? Infinity)
  const hi = p.max ?? Math.max(...p.values, p.target ?? -Infinity)
  const span = hi - lo || 1
  // Leave room for the end dot's radius so it is not clipped.
  const y = (v: number) => 2 + (H - 4) * (1 - (v - lo) / span)
  const x = (i: number) => (i / (p.values.length - 1)) * W
  const d = p.values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join(" ")
  const last = p.values[p.values.length - 1]!
  const summary = `From ${fmt(p.values[0]!)} to ${fmt(last)}, lowest ${fmt(Math.min(...p.values))}, highest ${fmt(Math.max(...p.values))}${p.target !== undefined ? `, target ${fmt(p.target)}` : ""}`
  return (
    <span className={`sparkline relative inline-flex shrink-0 align-middle ${p.size === "sm" ? "sparkline-sm" : "sparkline-md"}`} data-dna="Sparkline">
      <svg role="img" aria-label={p.label} aria-describedby={descId} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block size-full overflow-visible">
        {p.target !== undefined && <line className="sparkline-target" x1={0} x2={W} y1={y(p.target)} y2={y(p.target)} vectorEffect="non-scaling-stroke" />}
        <path className="sparkline-line" d={d} vectorEffect="non-scaling-stroke" />
      </svg>
      {/* The end dot is HTML, so it stays round however the SVG stretches. */}
      <span aria-hidden className="sparkline-dot" style={{ top: `${(y(last) / H) * 100}%` }} />
      <span id={descId} className="sr-only">{summary}</span>
    </span>
  )
}
