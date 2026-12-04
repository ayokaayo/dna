import type { ToneValue, VisualPaint, VisualScene } from "@dna/contracts"
import Svg, { Circle, Path, Rect } from "react-native-svg"
import { useTheme } from "../theme.tsx"
import { toneFill, toneText } from "./tone.ts"

export function Visual({ scene, tone }: { scene: VisualScene; tone: ToneValue }) {
  const { tokens, color } = useTheme()
  const paint: Record<VisualPaint, string> = { paper: color.bg.surface, soft: toneFill(color, tone), ink: color.fg.default, line: color.border.default, accent: tone === "neutral" ? color.fg.muted : toneText(color, tone), none: "none" }
  return <Svg width="100%" height="100%" viewBox={`0 0 ${scene.width} ${scene.height}`} preserveAspectRatio="xMidYMid meet" accessible={false}>
    {scene.shapes.map((s, i) => {
      const shared = { fill: paint[s.fill], ...(s.stroke && { stroke: paint[s.stroke], strokeWidth: tokens.borderWidth.default }), ...(s.transform && { transform: s.transform }) }
      if (s.kind === "path") return <Path key={i} {...shared} d={s.d} />
      if (s.kind === "circle") return <Circle key={i} {...shared} cx={s.cx} cy={s.cy} r={s.r} />
      return <Rect key={i} {...shared} x={s.x} y={s.y} width={s.width} height={s.height} rx={s.rounded ? tokens.radius.md : 0} />
    })}
  </Svg>
}
