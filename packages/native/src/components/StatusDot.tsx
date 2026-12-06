import { parseProps, StatusDotContract, type InputPropsOf } from "@dna/contracts"
import { View } from "react-native"
import { toneMark, toneRing } from "../lib/tone.ts"
import { useTheme } from "../theme.tsx"

export type StatusDotProps = InputPropsOf<typeof StatusDotContract>

/** A dot in two colours, as on @dna/web: the tone's mark and a darker 1px ring. */
export function StatusDot(props: StatusDotProps) {
  const p = parseProps(StatusDotContract, props)
  const { tokens, color } = useTheme()
  const size = tokens.space.xs
  return (
    <View
      testID="dna:StatusDot"
      role="img"
      accessible
      accessibilityLabel={p.label}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: toneMark(color, p.tone), borderWidth: tokens.borderWidth.default, borderColor: toneRing(color, p.tone) }}
    />
  )
}
