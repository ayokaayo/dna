import { StackContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { tv } from "../lib/tv.ts"
import { parseProps } from "../lib/contract.ts"
import { gap, padding } from "../lib/space.ts"

export type StackProps = InputPropsOf<typeof StackContract> & { children?: ReactNode }

const stack = tv({
  base: "flex min-w-none",
  variants: {
    direction: { row: "flex-row", column: "flex-col" },
    align: { start: "items-start", center: "items-center", end: "items-end", stretch: "items-stretch", baseline: "items-baseline" },
    justify: { start: "justify-start", center: "justify-center", end: "justify-end", between: "justify-between" },
    wrap: { true: "flex-wrap" },
    grow: { true: "grow" },
    maxWidth: { none: "", md: "w-full max-w-content-md" },
  },
})

export function Stack(props: StackProps) {
  const p = parseProps(StackContract, props)
  return (
    <div className={`${stack(p)} ${gap[p.gap]} ${padding[p.padding]}`} data-dna="Stack">
      {props.children}
    </div>
  )
}
