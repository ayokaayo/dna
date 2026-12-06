import { CardContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { Link as AriaLink } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { textStyle } from "../lib/text.ts"
import { EnclosedContext } from "../lib/enclosure.ts"

export type CardProps = InputPropsOf<typeof CardContract> & {
  children?: ReactNode
  visual?: ReactNode
  /** Badges, counters or status dots beside the title. */
  meta?: ReactNode
  /** Buttons along the bottom, primary last. */
  actions?: ReactNode
}

/**
 * One object in a box. With href the title is the card's one link and its
 * hit area stretches over the card, so the card is read once, as its title.
 */
export function Card(props: CardProps) {
  const p = parseProps(CardContract, props)
  const Heading = `h${p.level}` as "h2" | "h3" | "h4"
  return (
    <article className="card relative flex flex-col gap-md min-w-none p-md bg-bg-surface text-fg-default rounded-md motion-colors" data-dna="Card">
      <EnclosedContext value>
        {props.visual}
        <div className="flex items-start gap-sm">
          <div className="flex flex-col gap-2xs min-w-none flex-1">
            {p.eyebrow && <span className="font-text text-label-sm text-fg-muted">{p.eyebrow}</span>}
            <Heading className={`${textStyle["heading.sm"]} text-fg-default`}>
              {p.href ? (
                <AriaLink href={p.href} className="card-link cursor-pointer" data-card-link="">
                  {p.title}
                </AriaLink>
              ) : (
                p.title
              )}
            </Heading>
            {p.description && <p className="font-text text-body-sm text-fg-muted">{p.description}</p>}
          </div>
          {props.meta && <div className="flex items-center gap-2xs shrink-0">{props.meta}</div>}
        </div>
        {props.children && <div className="relative flex flex-col gap-sm min-w-none">{props.children}</div>}
        {props.actions && <div className="relative flex flex-wrap items-center justify-end gap-xs">{props.actions}</div>}
      </EnclosedContext>
    </article>
  )
}
