import { DividerContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { View } from "react-native"
import Svg, { Path, Rect } from "react-native-svg"
import { useTheme } from "../theme.tsx"

export type DividerProps = InputPropsOf<typeof DividerContract>

type Pattern = DividerProps["pattern"]

/** How many stroke widths each pattern swings across the line; the web's mask tiles use the same geometry. */
const THICKNESS = { solid: 1, dotted: 1, dashed: 1, wave: 6, zigzag: 6 } as const

/**
 * The pattern along a line `length` long, in stroke widths `w`, as if horizontal; a vertical line swaps x and y.
 * Dots and dashes are squares and bars; wave and zigzag are one stroked path.
 */
function shape(pattern: Exclude<Pattern, "solid" | undefined>, length: number, w: number) {
  if (pattern === "dotted" || pattern === "dashed") {
    const [on, period] = pattern === "dotted" ? [1, 2] : [4, 6]
    const bars: Array<{ at: number; size: number }> = []
    for (let at = 0; at < length; at += period * w) bars.push({ at, size: Math.min(on * w, length - at) })
    return { bars }
  }
  const d: string[] = []
  if (pattern === "zigzag") {
    d.push(`M0 ${5.25 * w}`)
    for (let x = 0; x < length; x += 8 * w) d.push(`L${x + 4 * w} ${0.75 * w}L${x + 8 * w} ${5.25 * w}`)
  } else {
    d.push(`M0 ${3 * w}`)
    for (let x = 0; x < length; x += 12 * w) d.push(`C${x + 2 * w} ${0.5 * w} ${x + 4 * w} ${0.5 * w} ${x + 6 * w} ${3 * w}S${x + 10 * w} ${5.5 * w} ${x + 12 * w} ${3 * w}`)
  }
  return { path: d.join("") }
}

export function Divider(props: DividerProps) {
  const p = parseProps(DividerContract, props)
  const { tokens, color } = useTheme()
  const [length, setLength] = useState(0)
  const horizontal = p.orientation === "horizontal"
  const w = tokens.borderWidth.default
  const ink = color.border[p.emphasis === "strong" ? "strong" : "default"]
  const thickness = THICKNESS[p.pattern] * w
  const drawn = p.pattern === "solid" || length === 0 ? null : shape(p.pattern, length, w)
  // Vertical lines draw the horizontal shape turned a quarter: swap the axes of each point.
  const turn = horizontal ? undefined : `matrix(0 1 1 0 0 0)`
  return (
    <View
      testID="dna:Divider"
      {...(p.decorative
        ? { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const }
        : { role: "separator" as const })}
      onLayout={p.pattern === "solid" ? undefined : (e) => setLength(horizontal ? e.nativeEvent.layout.width : e.nativeEvent.layout.height)}
      style={{
        flexShrink: 0,
        alignSelf: "stretch",
        overflow: "hidden",
        ...(p.pattern === "solid" && { backgroundColor: ink }),
        ...(horizontal ? { height: thickness } : { width: thickness }),
      }}
    >
      {drawn && (
        <Svg width={horizontal ? length : thickness} height={horizontal ? thickness : length}>
          {drawn.bars?.map((b) => (
            <Rect key={b.at} transform={turn} x={b.at} y={0} width={b.size} height={w} fill={ink} />
          ))}
          {drawn.path && <Path transform={turn} d={drawn.path} fill="none" stroke={ink} strokeWidth={w} />}
        </Svg>
      )}
    </View>
  )
}
