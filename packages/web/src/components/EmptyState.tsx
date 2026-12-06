import { EmptyStateContract, type InputPropsOf } from "@dna/contracts"
import { Children, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { textStyle } from "../lib/text.ts"
import { ICONS } from "./Icon.tsx"

export type EmptyStateProps = InputPropsOf<typeof EmptyStateContract> & {
  /** The action that fills the empty space, and an optional second one. */
  actions?: ReactNode
  visual?: ReactNode
}

export function EmptyState(props: EmptyStateProps) {
  const p = parseProps(EmptyStateContract, props)
  const Glyph = ICONS[p.icon]
  const Heading = `h${p.level}` as "h2" | "h3" | "h4"
  return (
    <div className="flex flex-col items-center gap-md px-lg py-2xl text-center text-fg-default" data-dna="EmptyState">
      {Children.toArray(props.visual).length > 0 ? <div className="flex justify-center w-full" style={{ maxWidth: "calc(var(--dna-size-control-lg) * 7)" }}>{props.visual}</div> : <Glyph aria-hidden className="size-[calc(var(--dna-size-icon-lg)*2)] text-fg-muted" weight="duotone" size="1em" />}
      <div className="flex flex-col items-center gap-2xs">
        <Heading className={textStyle["heading.sm"]}>{p.title}</Heading>
        {p.description && <p className="font-text text-body-sm text-fg-muted max-w-[48ch]">{p.description}</p>}
      </div>
      {props.actions && <div className="flex flex-wrap justify-center gap-xs">{props.actions}</div>}
    </div>
  )
}
