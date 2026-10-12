import { DialogTriggerContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { DialogTrigger as AriaDialogTrigger } from "react-aria-components"
import { useContractProps } from "../lib/contract.ts"

export type DialogTriggerProps = InputPropsOf<typeof DialogTriggerContract> & {
  /** Exactly a Button, then a Dialog. */
  children: [ReactNode, ReactNode]
}

export function DialogTrigger(props: DialogTriggerProps) {
  const p = useContractProps(DialogTriggerContract, props)
  return <AriaDialogTrigger defaultOpen={p.defaultOpen}>{props.children}</AriaDialogTrigger>
}
