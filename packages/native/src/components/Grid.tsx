import { GridContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Children, type ReactNode } from "react"
import { View } from "react-native"
import { useTheme } from "../theme.tsx"

export type GridProps = InputPropsOf<typeof GridContract> & { children?: ReactNode }

/** React Native has no CSS grid, so cells are laid out in rows of equal flex children. */
export function Grid(props: GridProps) {
  const p = parseProps(GridContract, props)
  const { tokens } = useTheme()
  const gap = tokens.space[p.gap]
  const cells = Children.toArray(props.children)
  const rows: ReactNode[][] = []
  for (let i = 0; i < cells.length; i += p.columns) rows.push(cells.slice(i, i + p.columns))
  return (
    <View testID="dna:Grid" style={{ gap, padding: tokens.space[p.padding] }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: "row", gap }}>
          {Array.from({ length: p.columns }, (_, c) => (
            <View key={c} style={{ flex: 1, minWidth: 0 }}>
              {row[c]}
            </View>
          ))}
        </View>
      ))}
    </View>
  )
}
