import { DialogTriggerContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Children, useState, type ReactNode } from "react"
import { DialogOpenContext, DialogStateContext } from "../lib/dialog.ts"

export type DialogTriggerProps = InputPropsOf<typeof DialogTriggerContract> & {
  /** Exactly a Button, then a Dialog. */
  children: [ReactNode, ReactNode]
}

export function DialogTrigger(props: DialogTriggerProps) {
  const p = parseProps(DialogTriggerContract, props)
  const [isOpen, setOpen] = useState(p.defaultOpen)
  const [button, dialog] = Children.toArray(props.children)
  return (
    <>
      <DialogOpenContext value={() => setOpen(true)}>{button}</DialogOpenContext>
      <DialogStateContext value={{ isOpen, close: () => setOpen(false) }}>{dialog}</DialogStateContext>
    </>
  )
}
