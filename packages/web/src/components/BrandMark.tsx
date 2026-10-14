import { BRAND_BLOB, brandMotionValues, DNA_LOADING_MOTION, DNA_MARK, DNA_SIGNATURE_MOTION, type BrandMotion } from "@dna/contracts"
import { useId, useSyncExternalStore } from "react"

const REDUCE = "(prefers-reduced-motion: reduce)"
const subscribe = (change: () => void) => {
  if (typeof matchMedia !== "function") return () => {}
  const query = matchMedia(REDUCE)
  query.addEventListener("change", change)
  return () => query.removeEventListener("change", change)
}
const reducedMotion = () => typeof matchMedia === "function" && matchMedia(REDUCE).matches

/**
 * Draws a BrandMotion as the source SVG does, in the current text colour: three blobs animated by SMIL under the
 * liquid filter that merges them, so the browser plays it with no script. Reduced motion draws the still mark
 * instead, in the motion's frame so nothing shifts.
 */
function BrandMotionSvg({ motion, className }: { motion: BrandMotion; className: string }) {
  const filter = `dna-liquid-${useId().replace(/[^\w-]/g, "")}`
  const reduced = useSyncExternalStore(subscribe, reducedMotion, () => false)
  const dur = `${motion.durationMs / 1000}s`
  const { blur, slope, intercept } = motion.liquid
  return (
    <svg aria-hidden viewBox={motion.viewBox.join(" ")} fill="currentColor" className={`shrink-0 ${className}`} data-motion={reduced ? "still" : "liquid"}>
      {reduced ? (
        DNA_MARK.shapes.map((shape, i) => <path key={i} d={shape.d} {...("transform" in shape && { transform: shape.transform })} />)
      ) : (
        <>
          <defs>
            <filter id={filter} x="-35%" y="-35%" width="170%" height="170%" colorInterpolationFilters="sRGB">
              <feGaussianBlur stdDeviation={blur} />
              <feColorMatrix values={`1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${slope} ${intercept}`} />
            </filter>
          </defs>
          <g filter={`url(#${filter})`}>
            {motion.blobs.map((b, i) => {
              const at = (values: readonly number[], pairs: boolean) => brandMotionValues(values.slice(0, pairs ? 2 : 1), pairs)
              return (
                <g key={i} transform={`translate(${at(b.translate, true)})`}>
                  <animateTransform attributeName="transform" type="translate" dur={dur} repeatCount="indefinite" calcMode="linear" values={brandMotionValues(b.translate, true)} />
                  <g transform={`rotate(${at(b.rotate, false)})`}>
                    <animateTransform attributeName="transform" type="rotate" dur={dur} repeatCount="indefinite" calcMode="linear" values={brandMotionValues(b.rotate, false)} />
                    <path d={BRAND_BLOB} transform={`scale(${at(b.scale, true)})`}>
                      <animateTransform attributeName="transform" type="scale" dur={dur} repeatCount="indefinite" calcMode="linear" values={brandMotionValues(b.scale, true)} />
                    </path>
                  </g>
                </g>
              )
            })}
          </g>
        </>
      )}
    </svg>
  )
}

/** DNA's loading loop (2.4s): the default mark of a ThinkingIndicator. Drawn only. */
export function DnaLoadingMark() {
  return <BrandMotionSvg motion={DNA_LOADING_MOTION} className="size-icon-lg" />
}

/** DNA's signature loop (11s): for a large brand moment, such as an assistant's welcome. Drawn only. */
export function DnaSignatureMark({ className = "size-3xl" }: { className?: string }) {
  return <BrandMotionSvg motion={DNA_SIGNATURE_MOTION} className={className} />
}
