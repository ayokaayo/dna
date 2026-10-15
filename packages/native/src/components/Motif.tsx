import { MOTIFS, MotifContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { View } from "react-native"
import { Visual } from "../lib/visual.tsx"
import { useTheme } from "../theme.tsx"

export type MotifProps = InputPropsOf<typeof MotifContract>
export function Motif(props: MotifProps) {
  const p = parseProps(MotifContract, props)
  const { tokens } = useTheme()
  return <View testID="dna:Motif" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: tokens.iconSize[p.size], height: tokens.iconSize[p.size], flexShrink: 0 }}><Visual scene={MOTIFS[p.kind]} tone={p.tone} /></View>
}
