import { SectionContract, type InputPropsOf } from "@dna/contracts"
import { useId, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { textStyle } from "../lib/text.ts"

export type SectionProps = InputPropsOf<typeof SectionContract> & {
  children?: ReactNode
  /** Beside the heading: a link such as View all, a button or a menu. */
  actions?: ReactNode
}

/** A titled part of a page, named by its heading. Unboxed: it groups without adding a frame. */
export function Section(props: SectionProps) {
  const p = parseProps(SectionContract, props)
  const id = useId()
  const Heading = `h${p.level}` as "h2" | "h3" | "h4"
  return (
    <section aria-labelledby={id} className="flex flex-col gap-sm min-w-none text-fg-default" data-dna="Section">
      <div className="flex flex-col gap-2xs min-w-none">
        <div className="flex flex-wrap items-center justify-between gap-xs min-w-none">
          <Heading id={id} className={`${textStyle["heading.sm"]} min-w-none`}>
            {p.title}
          </Heading>
          {props.actions && <div className="flex items-center gap-xs">{props.actions}</div>}
        </div>
        {p.description && <p className="font-text text-body-sm text-fg-muted">{p.description}</p>}
      </div>
      {props.children && <div className="flex flex-col gap-sm min-w-none">{props.children}</div>}
    </section>
  )
}
