import { parseProps, SurfaceContract, type InputPropsOf } from "@dna/contracts"
import { useId, type ReactNode } from "react"
import { EnclosedContext } from "../lib/enclosure.ts"
import { StyleSheet, View } from "react-native"
import Svg, { Circle, Defs, Line, Path, Pattern, Rect } from "react-native-svg"
import { useTheme } from "../theme.tsx"

export type SurfaceProps = InputPropsOf<typeof SurfaceContract> & { children?: ReactNode }

type Backdrop = Exclude<SurfaceProps["pattern"], "none" | undefined>

/** The backdrop tile, in border.pattern: the same tiles as the web's surface-pattern utility. */
function Tile({ pattern, size, w, ink }: { pattern: Backdrop; size: number; w: number; ink: string }) {
  if (pattern === "dots") return <Circle cx={size / 2} cy={size / 2} r={w} fill={ink} />
  if (pattern === "grid")
    return <Path d={`M0 ${w / 2}H${size}M${w / 2} 0V${size}`} stroke={ink} strokeWidth={w} fill="none" />
  // 45° lines: one diagonal across the tile plus the corners it wraps into, so tiles join seamlessly.
  return (
    <>
      <Line x1={0} y1={size} x2={size} y2={0} stroke={ink} strokeWidth={w} />
      <Line x1={-size / 2} y1={size / 2} x2={size / 2} y2={-size / 2} stroke={ink} strokeWidth={w} />
      <Line x1={size / 2} y1={size * 1.5} x2={size * 1.5} y2={size / 2} stroke={ink} strokeWidth={w} />
    </>
  )
}

export function Surface(props: SurfaceProps) {
  const p = parseProps(SurfaceContract, props)
  const { tokens, color } = useTheme()
  const id = `dna-surface-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const pattern = p.pattern === "none" ? undefined : p.pattern
  const size = pattern === "dots" ? tokens.space.md : pattern === "grid" ? tokens.space.lg : tokens.space.sm * Math.SQRT2
  return (
    <View
      testID="dna:Surface"
      style={{
        backgroundColor: color.bg[p.background],
        padding: tokens.space[p.padding],
        borderRadius: tokens.radius[p.radius],
        borderWidth: p.border ? tokens.borderWidth.default : 0,
        borderColor: color.border.default,
        ...(p.shadow && { boxShadow: tokens.shadow[p.shadow] }),
        ...(pattern && { overflow: "hidden" as const }),
        minWidth: 0,
      }}
    >
      {pattern && (
        <Svg testID="dna:Surface-pattern" width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <Pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
              <Tile pattern={pattern} size={size} w={tokens.borderWidth.default} ink={color.border.pattern} />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      )}
      <EnclosedContext value>{props.children}</EnclosedContext>
    </View>
  )
}
