import { GridContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Children, useState, type ReactNode } from "react"
import { View } from "react-native"
import { useTheme } from "../theme.tsx"

export type GridProps = InputPropsOf<typeof GridContract> & { children?: ReactNode }

/**
 * React Native has no CSS grid, so cells are laid out in rows of equal flex children. With reflow, as on
 * @dna/web, the grid measures itself: at most two columns below the expanded size class, one below medium.
 */
export function Grid(props: GridProps) {
  const p = parseProps(GridContract, props)
  const { tokens } = useTheme()
  const [width, setWidth] = useState<number | undefined>(undefined)
  const gap = tokens.space[p.gap]
  const columns =
    !p.reflow || width === undefined ? p.columns : width < tokens.breakpoint.medium ? Math.min(p.columns, p.compactColumns) : width < tokens.breakpoint.expanded ? Math.min(p.columns, 2) : p.columns
  const cells = Children.toArray(props.children)
  const rows: ReactNode[][] = []
  for (let i = 0; i < cells.length; i += columns) rows.push(cells.slice(i, i + columns))
  return (
    <View testID="dna:Grid" style={{ gap, padding: tokens.space[p.padding] }} {...(p.reflow && { onLayout: (e) => setWidth(e.nativeEvent.layout.width) })}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: "row", gap }}>
          {/* Reflowed to two, an odd last cell takes the whole row, as on @dna/web. */}
          {Array.from({ length: columns < p.columns && columns === 2 && row.length === 1 ? 1 : columns }, (_, c) => (
            <View key={c} style={{ flex: 1, minWidth: 0 }}>
              {row[c]}
            </View>
          ))}
        </View>
      ))}
    </View>
  )
}
