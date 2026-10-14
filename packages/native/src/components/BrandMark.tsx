import { brandMotionAt, decodeBrandFrames, DNA_LOADING_MOTION, DNA_SIGNATURE_MOTION, type BrandMotion } from "@dna/contracts"
import { useEffect, useState } from "react"
import { View } from "react-native"
import Svg, { G, Path } from "react-native-svg"
import { useReducedMotion } from "../lib/motion.ts"
import { useTheme } from "../theme.tsx"

type Frames = () => Promise<string>
const loadingFrames: Frames = () => import("@dna/contracts/brand-frames").then((m) => m.DNA_LOADING_FRAMES)
const signatureFrames: Frames = () => import("@dna/contracts/brand-frames").then((m) => m.DNA_SIGNATURE_FRAMES)

/** react-native-svg doesn't play SVG animation, so the loop is stepped from JS at about 30 frames a second. */
const STEP_MS = 33

/**
 * Draws a BrandMotion in a colour: the still keyframe at once, then the loop once its keyframes load. The same
 * keyframes and interpolation as @dna/web, so both platforms move alike. Reduced motion keeps the still.
 */
function BrandMotionSvg({ motion, frames, size, color }: { motion: BrandMotion; frames: Frames; size: number; color: string }) {
  const reduced = useReducedMotion()
  const [at, setAt] = useState<{ d: string; tilt?: string }>({ d: motion.still })
  useEffect(() => {
    setAt({ d: motion.still })
    if (reduced) return
    let live = true
    let raf = 0
    let last = -Infinity
    frames().then((encoded) => {
      if (!live) return
      const decoded = decodeBrandFrames(motion, encoded)
      const tick = (now: number) => {
        if (now - last >= STEP_MS) {
          last = now
          setAt(brandMotionAt(motion, decoded, now))
        }
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, () => {})
    return () => {
      live = false
      cancelAnimationFrame(raf)
    }
  }, [motion, frames, reduced])
  const stroke = motion.stroke ? { stroke: color, strokeWidth: motion.stroke, strokeLinejoin: "round" as const, strokeLinecap: "round" as const } : {}
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width={size} height={size} viewBox={motion.viewBox.join(" ")}>
        <G {...(at.tilt && { transform: at.tilt })}>
          <Path d={at.d} fill={color} {...stroke} />
        </G>
      </Svg>
    </View>
  )
}

/** DNA's loading loop (2.4s, with a slight tilt): the default mark of a ThinkingIndicator. Drawn only. */
export function DnaLoadingMark() {
  const { tokens, color } = useTheme()
  return <BrandMotionSvg motion={DNA_LOADING_MOTION} frames={loadingFrames} size={tokens.iconSize.lg} color={color.fg.default} />
}

/** DNA's signature loop (11s): for a large brand moment, such as an assistant's welcome. Drawn only. */
export function DnaSignatureMark({ size, color: tint }: { size?: number; color?: string }) {
  const { tokens, color } = useTheme()
  return <BrandMotionSvg motion={DNA_SIGNATURE_MOTION} frames={signatureFrames} size={size ?? tokens.space["3xl"]} color={tint ?? color.fg.default} />
}
