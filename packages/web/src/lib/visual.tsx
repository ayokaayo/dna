import type { ToneValue, VisualPaint, VisualScene } from "@dna/contracts"

/** Paint is resolved at render time, so changing mode/theme never rebuilds artwork. */
export function Visual({ scene, tone }: { scene: VisualScene; tone: ToneValue }) {
  const paint: Record<VisualPaint, string> = {
    paper: "var(--dna-color-bg-surface)", soft: `var(--dna-color-bg-${tone === "neutral" ? "neutral" : `${tone}-subtle`})`,
    ink: "var(--dna-color-fg-default)", line: "var(--dna-color-border-default)",
    accent: `var(--dna-color-fg-${tone === "neutral" ? "muted" : tone})`, none: "none",
  }
  return <svg aria-hidden="true" focusable="false" viewBox={`0 0 ${scene.width} ${scene.height}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: "block" }}>
    {scene.shapes.map((s, i) => {
      const shared = { fill: paint[s.fill], ...(s.stroke && { stroke: paint[s.stroke], strokeWidth: "var(--dna-border-width-default)" }), transform: s.transform }
      if (s.kind === "path") return <path key={i} {...shared} d={s.d} />
      if (s.kind === "circle") return <circle key={i} {...shared} cx={s.cx} cy={s.cy} r={s.r} />
      return <rect key={i} {...shared} x={s.x} y={s.y} width={s.width} height={s.height} rx={s.rounded ? "var(--dna-radius-md)" : 0} />
    })}
  </svg>
}
