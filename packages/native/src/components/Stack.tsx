import { parseProps, StackContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { View } from "react-native"
import { useTheme } from "../theme.tsx"

export type StackProps = InputPropsOf<typeof StackContract> & { children?: ReactNode }

const align = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch", baseline: "baseline" } as const
const justify = { start: "flex-start", center: "center", end: "flex-end", between: "space-between" } as const

export function Stack(props: StackProps) {
  const p = parseProps(StackContract, props)
  const { tokens } = useTheme()
  return (
    <View
      testID="dna:Stack"
      style={{
        flexDirection: p.direction,
        gap: tokens.space[p.gap],
        padding: tokens.space[p.padding],
        alignItems: align[p.align],
        justifyContent: justify[p.justify],
        flexWrap: p.wrap ? "wrap" : "nowrap",
        flexGrow: p.grow ? 1 : 0,
        minWidth: 0,
        ...(p.maxWidth === "md" ? { width: "100%", maxWidth: tokens.contentSize.md } as const : {}),
      }}
    >
      {props.children}
    </View>
  )
}
