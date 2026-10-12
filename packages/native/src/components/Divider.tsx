import { DividerContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { View } from "react-native"
import { useTheme } from "../theme.tsx"

export type DividerProps = InputPropsOf<typeof DividerContract>

export function Divider(props: DividerProps) {
  const p = parseProps(DividerContract, props)
  const { tokens, color } = useTheme()
  const horizontal = p.orientation === "horizontal"
  return (
    <View
      testID="dna:Divider"
      {...(p.decorative
        ? { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const }
        : { role: "separator" as const })}
      style={{
        flexShrink: 0,
        backgroundColor: color.border[p.emphasis === "strong" ? "strong" : "default"],
        ...(horizontal ? { height: tokens.borderWidth.default, alignSelf: "stretch" } : { width: tokens.borderWidth.default, alignSelf: "stretch" }),
      }}
    />
  )
}
