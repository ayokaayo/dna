import { PopoverContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode, RefObject } from "react"
import { Dialog as AriaDialog, DialogTrigger, Heading, Popover as AriaPopover } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"

export type PopoverProps = InputPropsOf<typeof PopoverContract> & {
  /** The Button that opens it. */
  trigger?: ReactNode
  children?: ReactNode
  /** Opens next to any element instead of a trigger, such as a roster cell. Pair with isOpen and onOpenChange. */
  triggerRef?: RefObject<Element | null>
  isOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

const placements = { top: "top", bottom: "bottom", start: "start", end: "end" } as const

/** A small titled panel next to a button or element. React Aria places it, flips it and handles dismissal. */
export function Popover(props: PopoverProps) {
  const p = parseProps(PopoverContract, props)
  const panel = (
    <AriaPopover
      placement={placements[p.placement]}
      offset={4}
      className="motion-pop max-w-dialog-sm bg-bg-raised stroke border-border-default shadow-overlay outline-none"
      {...(props.triggerRef && { triggerRef: props.triggerRef })}
      {...(props.triggerRef && props.isOpen !== undefined && { isOpen: props.isOpen })}
      {...(props.triggerRef && props.onOpenChange && { onOpenChange: props.onOpenChange })}
    >
      <AriaDialog className="flex flex-col gap-xs p-md outline-none" data-dna="Popover">
        <Heading slot="title" className={p.hideTitle ? "sr-only" : "font-text text-label-md text-fg-default"}>
          {p.title}
        </Heading>
        <EnclosedContext value>{props.children}</EnclosedContext>
      </AriaDialog>
    </AriaPopover>
  )
  if (props.triggerRef || !props.trigger) return panel
  return (
    <DialogTrigger
      defaultOpen={p.defaultOpen}
      {...(props.isOpen !== undefined && { isOpen: props.isOpen })}
      {...(props.onOpenChange && { onOpenChange: props.onOpenChange })}
    >
      {props.trigger}
      {panel}
    </DialogTrigger>
  )
}
