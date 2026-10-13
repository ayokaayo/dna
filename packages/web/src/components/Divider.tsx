import { DividerContract, type InputPropsOf } from "@dna/contracts"
import { parseProps } from "../lib/contract.ts"
import { tv } from "../lib/tv.ts"

export type DividerProps = InputPropsOf<typeof DividerContract>

const divider = tv({
  base: "shrink-0 border-0 divider-pattern",
  variants: {
    // A filled box at the stroke width rather than a border, so it never adds to a neighbour's stroke.
    orientation: { horizontal: "h-(--dna-border-width-default) w-full", vertical: "w-(--dna-border-width-default) self-stretch" },
    emphasis: { subtle: "bg-border-default", strong: "bg-border-strong" },
  },
})

export function Divider(props: DividerProps) {
  const p = parseProps(DividerContract, props)
  return (
    <div
      {...(p.decorative ? { "aria-hidden": true } : { role: "separator", "aria-orientation": p.orientation })}
      data-orientation={p.orientation}
      data-pattern={p.pattern}
      className={divider({ orientation: p.orientation, emphasis: p.emphasis })}
      data-dna="Divider"
    />
  )
}
