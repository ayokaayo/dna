import { TooltipContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { Tooltip as AriaTooltip, TooltipTrigger } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"

export type TooltipProps = InputPropsOf<typeof TooltipContract> & {
  /** Exactly one Button. */
  children: ReactNode
}

/** How long the pointer rests on the button before the hint shows. Focus shows it at once. */
const DELAY_MS = 600

export function Tooltip(props: TooltipProps) {
  const p = parseProps(TooltipContract, props)
  return (
    <TooltipTrigger delay={DELAY_MS}>
      {props.children}
      <AriaTooltip
        placement={p.placement}
        offset={4}
        className="motion-pop max-w-dialog-sm px-xs py-3xs bg-bg-raised stroke border-border-default shadow-overlay font-text text-label-sm text-fg-default"
        data-dna="Tooltip"
      >
        {p.text}
      </AriaTooltip>
    </TooltipTrigger>
  )
}
