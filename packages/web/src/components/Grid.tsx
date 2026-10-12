import { GridContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { useContractProps } from "../lib/contract.ts"
import { gap, padding } from "../lib/space.ts"

export type GridProps = InputPropsOf<typeof GridContract> & { children?: ReactNode }

const columns: Record<number, string> = {
  1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5", 6: "grid-cols-6",
  7: "grid-cols-7", 8: "grid-cols-8", 9: "grid-cols-9", 10: "grid-cols-10", 11: "grid-cols-11", 12: "grid-cols-12",
}

export function Grid(props: GridProps) {
  const p = useContractProps(GridContract, props)
  return (
    <div className={`grid min-w-none ${columns[p.columns]} ${gap[p.gap]} ${padding[p.padding]}`} data-dna="Grid">
      {props.children}
    </div>
  )
}
