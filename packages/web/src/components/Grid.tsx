import { GridContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { gap, padding } from "../lib/space.ts"

export type GridProps = InputPropsOf<typeof GridContract> & { children?: ReactNode }

const columns: Record<number, string> = {
  1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5", 6: "grid-cols-6",
  7: "grid-cols-7", 8: "grid-cols-8", 9: "grid-cols-9", 10: "grid-cols-10", 11: "grid-cols-11", 12: "grid-cols-12",
}

/**
 * Equal columns. With reflow (the default) the grid measures its container, not the window, and drops to two
 * columns below the expanded size class and to one below medium, so a card grid reads in a narrow panel too.
 */
export function Grid(props: GridProps) {
  const p = parseProps(GridContract, props)
  const cells = (
    <div
      className={`grid min-w-none ${columns[p.columns]} ${gap[p.gap]} ${padding[p.padding]}`}
      {...(p.reflow
        ? { "data-reflow": p.columns > 2 ? "wide" : p.columns === 2 ? "two" : "one", ...(p.compactColumns === 2 && p.columns > 1 && { "data-compact": "two" }) }
        : { "data-dna": "Grid" })}
    >
      {props.children}
    </div>
  )
  return p.reflow ? (
    <div className="grid-reflow min-w-none" data-dna="Grid">
      {cells}
    </div>
  ) : (
    cells
  )
}
