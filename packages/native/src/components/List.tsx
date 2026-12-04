import { ListContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Children, type ReactNode } from "react"
import { View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useTheme } from "../theme.tsx"

export type ListProps = InputPropsOf<typeof ListContract> & { children: ReactNode }

/** Rows with one stroke between them; boxed adds the surface, edge and corners. */
export function List(props: ListProps) {
  const p = parseProps(ListContract, props)
  const { tokens, color } = useTheme()
  const rows = Children.toArray(props.children)
  return (
    <View
      testID="dna:List"
      role="list"
      accessibilityLabel={p.label}
      style={{
        minWidth: 0,
        ...(p.boxed && {
          backgroundColor: color.bg.surface,
          borderWidth: tokens.borderWidth.default,
          borderColor: color.border.default,
          borderRadius: tokens.radius.md,
          overflow: "hidden" as const,
        }),
      }}
    >
      <EnclosedContext value>
        {rows.map((row, i) => (
          <View key={i} role="listitem" style={i > 0 ? { borderTopWidth: tokens.borderWidth.default, borderTopColor: color.border.default } : undefined}>
            {row}
          </View>
        ))}
      </EnclosedContext>
    </View>
  )
}
