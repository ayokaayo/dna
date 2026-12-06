import { parseProps, SkeletonContract, skeletonGhost, type InputPropsOf } from "@dna/contracts"
import { View } from "react-native"
import { GhostView } from "../lib/ghost.tsx"

export type SkeletonProps = InputPropsOf<typeof SkeletonContract>

export function Skeleton(props: SkeletonProps) {
  const p = parseProps(SkeletonContract, props)
  return (
    <View testID="dna:Skeleton" aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <GhostView ghost={skeletonGhost(p)} />
    </View>
  )
}
