import { BRAND_BLOB, brandMotionAt, DNA_LOADING_MOTION, DNA_MARK, DNA_SIGNATURE_MOTION, type BrandMotion } from "@dna/contracts"
import { useEffect, useId, useState } from "react"
import { View } from "react-native"
import Svg, { Defs, FeColorMatrix, FeGaussianBlur, Filter, G, Path } from "react-native-svg"
import { useReducedMotion } from "../lib/motion.ts"
import { useTheme } from "../theme.tsx"

/** react-native-svg doesn't play SVG animation, so the blobs are stepped from JS at about 30 frames a second. */
const STEP_MS = 33

/**
 * Draws a BrandMotion as on @dna/web: three blobs under the liquid filter that merges them, moved by the same
 * keyframes and interpolation SMIL uses there. Reduced motion draws the still mark in the motion's frame.
 */
function BrandMotionSvg({ motion, size, color }: { motion: BrandMotion; size: number; color: string }) {
  const reduced = useReducedMotion()
  const filter = `dna-liquid-${useId().replace(/[^\w-]/g, "")}`
  const [blobs, setBlobs] = useState(() => brandMotionAt(motion, 0))
  useEffect(() => {
    if (reduced) return
    let raf = 0
    let last = -Infinity
    let start: number | null = null
    const tick = (now: number) => {
      start ??= now
      if (now - last >= STEP_MS) {
        last = now
        setBlobs(brandMotionAt(motion, now - start))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [motion, reduced])
  const { blur, slope, intercept } = motion.liquid
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width={size} height={size} viewBox={motion.viewBox.join(" ")}>
        {reduced ? (
          DNA_MARK.shapes.map((shape, i) => <Path key={i} d={shape.d} fill={color} {...("transform" in shape && { transform: shape.transform })} />)
        ) : (
          <>
            <Defs>
              <Filter id={filter} x="-35%" y="-35%" width="170%" height="170%">
                <FeGaussianBlur stdDeviation={blur} />
                <FeColorMatrix type="matrix" values={[1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, slope, intercept]} />
              </Filter>
            </Defs>
            <G filter={`url(#${filter})`}>
              {blobs.map((transform, i) => (
                <G key={i} transform={transform}>
                  <Path d={BRAND_BLOB} fill={color} />
                </G>
              ))}
            </G>
          </>
        )}
      </Svg>
    </View>
  )
}

/** DNA's loading loop (2.4s): the default mark of a ThinkingIndicator. Drawn only. */
export function DnaLoadingMark() {
  const { tokens, color } = useTheme()
  return <BrandMotionSvg motion={DNA_LOADING_MOTION} size={tokens.iconSize.lg} color={color.fg.default} />
}

/** DNA's signature loop (11s): for a large brand moment, such as an assistant's welcome. Drawn only. */
export function DnaSignatureMark({ size, color: tint }: { size?: number; color?: string }) {
  const { tokens, color } = useTheme()
  return <BrandMotionSvg motion={DNA_SIGNATURE_MOTION} size={size ?? tokens.space["3xl"]} color={tint ?? color.fg.default} />
}
