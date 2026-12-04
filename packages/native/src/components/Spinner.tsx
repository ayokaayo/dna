import { parseProps, SpinnerContract, type InputPropsOf } from "@dna/contracts"
import { Animated, View } from "react-native"
import Svg, { Circle } from "react-native-svg"
import { useSpin } from "../lib/motion.ts"
import { useTheme } from "../theme.tsx"
import { Hug } from "../lib/hug.tsx"

export type SpinnerProps = InputPropsOf<typeof SpinnerContract>

/** The drawing alone, in a given colour, so a Button can use it in place of an icon. */
export function SpinnerGlyph({ size, color }: { size: number; color: string }) {
  const spin = useSpin()
  return (
    <Animated.View style={[{ width: size, height: size }, spin]}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="9.5" stroke={color} strokeWidth="2.5" opacity={0.2} />
        <Circle cx="12" cy="12" r="9.5" stroke={color} strokeWidth="2.5" strokeDasharray="15 45" />
      </Svg>
    </Animated.View>
  )
}

export function Spinner(props: SpinnerProps) {
  const p = parseProps(SpinnerContract, props)
  const { tokens, color } = useTheme()
  return (
    <Hug>
      <View
        testID="dna:Spinner"
        role="progressbar"
        accessible
        accessibilityLabel={p.label}
        accessibilityState={{ busy: true }}
       
      >
        <SpinnerGlyph size={tokens.iconSize[p.size]} color={color.fg[p.color]} />
      </View>
    </Hug>
  )
}
