import { brandMotionAt, decodeBrandFrames, DNA_LOADING_MOTION, DNA_SIGNATURE_MOTION, type BrandMotion } from "@dna/contracts"
import { useEffect, useRef } from "react"

type Frames = () => Promise<string>
const loadingFrames: Frames = () => import("@dna/contracts/brand-frames").then((m) => m.DNA_LOADING_FRAMES)
const signatureFrames: Frames = () => import("@dna/contracts/brand-frames").then((m) => m.DNA_SIGNATURE_FRAMES)

/**
 * Draws a BrandMotion in the current text colour: the still keyframe at once, then the loop once its keyframes
 * load. Each animation frame writes the path straight to the DOM, so React never re-renders it. Reduced motion
 * keeps the still, as the source SVGs do.
 */
function BrandMotionSvg({ motion, frames, className }: { motion: BrandMotion; frames: Frames; className: string }) {
  const path = useRef<SVGPathElement>(null)
  const group = useRef<SVGGElement>(null)
  useEffect(() => {
    const reduce = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null
    let decoded: Float64Array | null = null
    let raf = 0
    let live = true
    const draw = (now: number) => {
      const at = brandMotionAt(motion, decoded!, now)
      path.current?.setAttribute("d", at.d)
      if (at.tilt) group.current?.setAttribute("transform", at.tilt)
      raf = requestAnimationFrame(draw)
    }
    const run = () => {
      cancelAnimationFrame(raf)
      if (decoded && !reduce?.matches) raf = requestAnimationFrame(draw)
      else {
        path.current?.setAttribute("d", motion.still)
        group.current?.removeAttribute("transform")
      }
    }
    const load = () =>
      frames().then((encoded) => {
        if (!live) return
        decoded ??= decodeBrandFrames(motion, encoded)
        run()
      }, () => {})
    const onChange = () => (decoded ? run() : reduce?.matches || load())
    if (!reduce?.matches) load()
    reduce?.addEventListener("change", onChange)
    return () => {
      live = false
      cancelAnimationFrame(raf)
      reduce?.removeEventListener("change", onChange)
    }
  }, [motion, frames])
  const [x, y, w, h] = motion.viewBox
  return (
    <svg aria-hidden viewBox={`${x} ${y} ${w} ${h}`} fill="currentColor" className={`shrink-0 ${className}`}>
      <g ref={group}>
        <path
          ref={path}
          d={motion.still}
          {...(motion.stroke && { stroke: "currentColor", strokeWidth: motion.stroke, strokeLinejoin: "round" as const, strokeLinecap: "round" as const })}
        />
      </g>
    </svg>
  )
}

/** DNA's loading loop (2.4s, with a slight tilt): the default mark of a ThinkingIndicator. Drawn only. */
export function DnaLoadingMark() {
  return <BrandMotionSvg motion={DNA_LOADING_MOTION} frames={loadingFrames} className="size-icon-lg" />
}

/** DNA's signature loop (11s): for a large brand moment, such as an assistant's welcome. Drawn only. */
export function DnaSignatureMark({ className = "size-3xl" }: { className?: string }) {
  return <BrandMotionSvg motion={DNA_SIGNATURE_MOTION} frames={signatureFrames} className={className} />
}
