/** One lobe of the mark, a unit egg: the separate top lobe, and every blob of the liquid motion. */
export const BRAND_BLOB = "M 0 -1 C .58 -1.08 1.03 -.53 1 .04 C .97 .63 .45 1.05 -.12 .98 C -.72 .91 -1.05 .48 -.98 -.1 C -.92 -.67 -.48 -.99 0 -1 Z"

/**
 * DNA's mark (Miguel's logo, "Branch Open", 2026-10-14): a cell dividing in two, with a third lobe set apart above.
 * It marks what AI made or does, and the brand. The viewBox is the source artwork's square, cropped to the shape
 * with a tenth of margin so it sits like the kit's icons. Each platform draws it in the current text colour.
 *
 * The source softens its edges with a blur-and-threshold filter; at icon sizes that only adds jagged edges, so the
 * mark is drawn as plain fills, the same shape.
 */
export const DNA_MARK = {
  viewBox: [193, 130, 908, 908] as const,
  shapes: [
    { d: "M 473.5 294.056 C 405.479 300.719 331.142 338.463 288.724 387.875 C 229.482 456.887 222.609 553.501 271.749 626.5 C 297.406 664.613 335.379 690.085 380.898 699.714 C 399.493 703.648 428.568 703.634 447.256 699.683 C 472.472 694.351 500.853 682.4 524 667.366 C 545.229 653.578 570.706 642.274 590.5 637.861 C 601.065 635.506 624.65 636.268 636.337 639.342 C 672.098 648.747 701.854 675.051 716.351 710.072 C 723.986 728.517 726.564 743.331 727.475 774 C 728.504 808.665 731.996 830.741 740.048 853.5 C 754.202 893.504 781.075 920.624 817.5 931.662 C 830.798 935.692 860.46 935.738 875.228 931.752 C 957.507 909.544 1019.69 818.556 1011.057 733 C 1004.689 669.883 969.726 625.514 915.14 611.276 C 898.792 607.011 869.902 607.232 852.782 611.752 C 831.357 617.409 813.11 626.526 789.5 643.368 C 775.3 653.498 768.934 657.047 759.538 660.07 C 727.012 670.536 688.392 647.011 667.158 603.796 C 650.615 570.128 646.146 536.619 652.515 494 C 669.333 381.454 598.871 292.176 494 293.156 C 487.125 293.22 477.9 293.625 473.5 294.056" },
    { d: BRAND_BLOB, transform: "translate(937 365) rotate(-27) scale(115 132)" },
  ],
} as const

/**
 * DNA's mark in motion (Miguel's approved liquid loops, 2026-10-14): three blobs that move, turn and stretch through
 * keyframes under a liquid filter, which blurs them and then cuts the blur at a threshold so they merge like drops.
 * Generated from docs/brand/dna-*-animated.svg by scripts/brand-motion.ts. Under reduced motion the still mark shows.
 */
export type BrandMotion = {
  viewBox: readonly number[]
  durationMs: number
  /** The liquid filter: a Gaussian blur, then alpha × slope + intercept. */
  liquid: { blur: number; slope: number; intercept: number }
  /** Each blob's keyframes, evenly spaced, the last repeating the first: translate and scale as x, y pairs. */
  blobs: readonly { translate: readonly number[]; rotate: readonly number[]; scale: readonly number[] }[]
}

/** SMIL `values` for one channel, for platforms that play SVG animation. */
export function brandMotionValues(values: readonly number[], pairs: boolean): string {
  const out: string[] = []
  for (let i = 0; i < values.length; i += pairs ? 2 : 1) out.push(pairs ? `${values[i]} ${values[i + 1]}` : String(values[i]))
  return out.join(";")
}

/** Each blob's transform `ms` into the loop, interpolated linearly between keyframes as SMIL's linear mode does. */
export function brandMotionAt(motion: BrandMotion, ms: number): string[] {
  const t = (((ms % motion.durationMs) + motion.durationMs) % motion.durationMs) / motion.durationMs
  return motion.blobs.map((b) => {
    const at = t * (b.rotate.length - 1)
    const k = Math.min(Math.floor(at), b.rotate.length - 2)
    const f = at - k
    const lerp = (v: readonly number[], i: number) => v[i]! + (v[i + (v === b.rotate ? 1 : 2)]! - v[i]!) * f
    const r = (n: number) => Math.round(n * 1e4) / 1e4
    return `translate(${r(lerp(b.translate, k * 2))} ${r(lerp(b.translate, k * 2 + 1))}) rotate(${r(lerp(b.rotate, k))}) scale(${r(lerp(b.scale, k * 2))} ${r(lerp(b.scale, k * 2 + 1))})`
  })
}
