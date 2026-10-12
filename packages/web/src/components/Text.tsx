import { TextContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { useContractProps } from "../lib/contract.ts"
import { fgColor, textStyle } from "../lib/text.ts"

export type TextProps = InputPropsOf<typeof TextContract> & { children: ReactNode }

const align = { start: "text-start", center: "text-center", end: "text-end" } as const

export function Text(props: TextProps) {
  const p = useContractProps(TextContract, props)
  const Tag: "p" | "h1" | "h2" | "h3" | "h4" = p.level ? (`h${p.level}` as "h1") : "p"
  const className = [textStyle[p.style], fgColor[p.color], align[p.align], p.truncate ? "truncate" : ""].join(" ")
  return (
    <Tag className={className} data-dna="Text">
      {props.children}
    </Tag>
  )
}
