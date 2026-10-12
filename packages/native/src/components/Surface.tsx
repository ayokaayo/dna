import { parseProps, SurfaceContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { EnclosedContext } from "../lib/enclosure.ts"
import { View } from "react-native"
import { useTheme } from "../theme.tsx"

export type SurfaceProps = InputPropsOf<typeof SurfaceContract> & { children?: ReactNode }

export function Surface(props: SurfaceProps) {
  const p = parseProps(SurfaceContract, props)
  const { tokens, color } = useTheme()
  return (
    <View
      testID="dna:Surface"
      style={{
        backgroundColor: color.bg[p.background],
        padding: tokens.space[p.padding],
        borderRadius: tokens.radius[p.radius],
        borderWidth: p.border ? tokens.borderWidth.default : 0,
        borderColor: color.border.default,
        ...(p.shadow && { boxShadow: tokens.shadow[p.shadow] }),
        minWidth: 0,
      }}
    >
      <EnclosedContext value>{props.children}</EnclosedContext>
    </View>
  )
}
