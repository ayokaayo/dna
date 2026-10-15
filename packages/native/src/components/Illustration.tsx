import { IllustrationContract, illustrationScene, parseProps, type InputPropsOf } from "@dna/contracts"
import { View } from "react-native"
import { Visual } from "../lib/visual.tsx"
import { useTheme } from "../theme.tsx"

export type IllustrationProps = InputPropsOf<typeof IllustrationContract>
export function Illustration(props: IllustrationProps) {
  const p = parseProps(IllustrationContract, props)
  const { tokens } = useTheme()
  const scene = illustrationScene(p.recipe, p.motif)
  return <View testID="dna:Illustration" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: "100%", maxWidth: tokens.controlSize.lg * { sm: 5, md: 7, lg: 9 }[p.size], aspectRatio: scene.width / scene.height }}><Visual scene={scene} tone={p.tone} /></View>
}
