import { SkeletonContract, skeletonGhost, type InputPropsOf } from "@dna/contracts"
import { parseProps } from "../lib/contract.ts"
import { GhostView } from "../lib/ghost.tsx"

export type SkeletonProps = InputPropsOf<typeof SkeletonContract>

export function Skeleton(props: SkeletonProps) {
  const p = parseProps(SkeletonContract, props)
  return (
    <span aria-hidden className="block min-w-none" data-dna="Skeleton">
      <GhostView ghost={skeletonGhost(p)} />
    </span>
  )
}
