/**
 * DNA's mark (Miguel's logo, 2026-10-14): one cell dividing in two. It marks what AI made or does, and the brand.
 * A single filled path; the viewBox is the source artwork's square, cropped to the shape with a tenth of margin
 * so it sits like the kit's icons. Each platform draws it in the current text colour.
 */
export const DNA_MARK = {
  viewBox: [196, 184, 859, 859] as const,
  d: "M 473.5 294.056 C 405.479 300.719 331.142 338.463 288.724 387.875 C 229.482 456.887 222.609 553.501 271.749 626.5 C 297.406 664.613 335.379 690.085 380.898 699.714 C 399.493 703.648 428.568 703.634 447.256 699.683 C 472.472 694.351 500.853 682.4 524 667.366 C 545.229 653.578 570.706 642.274 590.5 637.861 C 601.065 635.506 624.65 636.268 636.337 639.342 C 672.098 648.747 701.854 675.051 716.351 710.072 C 723.986 728.517 726.564 743.331 727.475 774 C 728.504 808.665 731.996 830.741 740.048 853.5 C 754.202 893.504 781.075 920.624 817.5 931.662 C 830.798 935.692 860.46 935.738 875.228 931.752 C 957.507 909.544 1019.69 818.556 1011.057 733 C 1004.689 669.883 969.726 625.514 915.14 611.276 C 898.792 607.011 869.902 607.232 852.782 611.752 C 831.357 617.409 813.11 626.526 789.5 643.368 C 775.3 653.498 768.934 657.047 759.538 660.07 C 727.012 670.536 688.392 647.011 667.158 603.796 C 650.615 570.128 646.146 536.619 652.515 494 C 669.333 381.454 598.871 292.176 494 293.156 C 487.125 293.22 477.9 293.625 473.5 294.056",
}

/**
 * DNA's mark in motion (Miguel's approved loops, 2026-10-14): one path morphing through keyframes, as in the
 * source SVGs in docs/brand. `still` is the first keyframe, drawn while the frames load and under reduced motion.
 * The keyframes live in `brand-frames.ts`, so a platform can import them on demand.
 */
export type BrandMotion = {
  viewBox: readonly number[]
  durationMs: number
  /** The path's commands in order: M takes two numbers, C six, Z none. */
  commands: string
  /** Numbers per keyframe. */
  count: number
  still: string
  /** Stroke width in viewBox units, in the fill colour: the loading mark's extra weight at small sizes. */
  stroke?: number
  /** A rotation per keyframe, in degrees about (cx, cy). */
  tilt?: { angles: readonly number[]; cx: number; cy: number }
}

/** Keyframes as one flat array (keyframe k starts at k × count), from tenths stored as deltas. */
export function decodeBrandFrames(motion: BrandMotion, encoded: string): Float64Array {
  const deltas = encoded.split(",")
  const out = new Float64Array(deltas.length)
  for (let i = 0; i < deltas.length; i++) out[i] = (i < motion.count ? 0 : out[i - motion.count]!) + Number(deltas[i])
  for (let i = 0; i < out.length; i++) out[i] = out[i]! / 10
  return out
}

/** The path and tilt `ms` into the loop, interpolated linearly between keyframes as SMIL's linear mode does. */
export function brandMotionAt(motion: BrandMotion, frames: Float64Array, ms: number): { d: string; tilt?: string } {
  const keys = frames.length / motion.count
  const at = (((ms % motion.durationMs) + motion.durationMs) % motion.durationMs) / motion.durationMs * keys
  const k = Math.floor(at) % keys
  const next = (k + 1) % keys
  const f = at - Math.floor(at)
  const a = k * motion.count
  const b = next * motion.count
  const parts: string[] = []
  let n = 0
  for (const c of motion.commands) {
    parts.push(c)
    const take = c === "M" ? 2 : c === "C" ? 6 : 0
    for (let i = 0; i < take; i++, n++) parts.push(String(Math.round((frames[a + n]! + (frames[b + n]! - frames[a + n]!) * f) * 10) / 10))
  }
  const t = motion.tilt
  if (!t) return { d: parts.join(" ") }
  const angle = t.angles[k]! + (t.angles[next]! - t.angles[k]!) * f
  return { d: parts.join(" "), tilt: `rotate(${angle.toFixed(3)} ${t.cx} ${t.cy})` }
}
