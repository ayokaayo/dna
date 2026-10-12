import { TextContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { fgColor, textStyle } from "../lib/text.ts"

export type TextProps = InputPropsOf<typeof TextContract> & { children: ReactNode }

const align = { start: "text-start", center: "text-center", end: "text-end" } as const

export function Text(props: TextProps) {
  const p = parseProps(TextContract, props)
  const Tag: "p" | "h1" | "h2" | "h3" | "h4" = p.level ? (`h${p.level}` as "h1") : "p"
  const middle = p.truncate === "middle" && typeof props.children === "string"
  const className = [
    textStyle[p.style],
    fgColor[p.color],
    align[p.align],
    p.truncate === "end" ? "truncate" : "",
    middle ? "flex min-w-none whitespace-nowrap" : "",
  ].join(" ")
  return (
    <Tag className={className} data-dna="Text">
      {middle ? <MiddleTruncate text={props.children as string} /> : props.children}
    </Tag>
  )
}

/**
 * CSS can only cut the end of a line, so the text is split: the head shrinks
 * with an ellipsis and the tail always shows. Both halves stay in the DOM, so
 * screen readers and copy-paste get the full text.
 */
function MiddleTruncate({ text }: { text: string }) {
  const keep = Math.min(12, Math.ceil(text.length * 0.4))
  return (
    <>
      <span className="truncate min-w-none">{text.slice(0, text.length - keep)}</span>
      <span className="shrink-0">{text.slice(text.length - keep)}</span>
    </>
  )
}
