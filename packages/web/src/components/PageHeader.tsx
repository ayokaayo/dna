import { PageHeaderContract, type InputPropsOf } from "@dna/contracts"
import { Children, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { textStyle } from "../lib/text.ts"
import { Link } from "./Link.tsx"
import { Tabs } from "./Tabs.tsx"

export type PageHeaderProps = InputPropsOf<typeof PageHeaderContract> & {
  /** With sections: one panel per section, in order. */
  children?: ReactNode
  /** Badges, counters or status dots beside the title. */
  meta?: ReactNode
  /** The page's actions, primary last. */
  actions?: ReactNode
  onSectionChange?: (id: string) => void
}

/**
 * The top of a page: a back link, the title with its status, a line about the page and its actions. With
 * sections, line tabs sit under the header and the page body is their panels. On a narrow page the actions
 * drop under the title.
 */
export function PageHeader(props: PageHeaderProps) {
  const p = parseProps(PageHeaderContract, props)
  const Heading = `h${p.level}` as "h1" | "h2"
  const panels = Children.toArray(props.children)
  if (!p.sections && panels.length > 0) throw new Error("<PageHeader> takes panels only with sections; put the page body after it")
  const header = (
    <header className="page-header flex flex-col gap-xs min-w-none text-fg-default">
      {p.back && <Link label={p.back.label} href={p.back.href} iconStart="arrow-left" style="label.md" />}
      <div className="page-header-row flex items-start gap-md min-w-none">
        <div className="flex flex-col gap-2xs min-w-none flex-1">
          {p.eyebrow && <span className="font-text text-label-sm text-fg-muted">{p.eyebrow}</span>}
          <div className="flex flex-wrap items-center gap-xs min-w-none">
            <Heading className={`${textStyle["heading.lg"]} min-w-none`}>{p.title}</Heading>
            {props.meta && <div className="flex items-center gap-2xs">{props.meta}</div>}
          </div>
          {p.description && <p className="font-text text-body-md text-fg-muted">{p.description}</p>}
        </div>
        {props.actions && <div className="flex flex-wrap items-center gap-xs">{props.actions}</div>}
      </div>
    </header>
  )
  if (!p.sections) {
    return (
      <div className="flex flex-col min-w-none" data-dna="PageHeader">
        {header}
      </div>
    )
  }
  const first = p.defaultSection ?? p.sections.find((s) => !s.isDisabled)?.id
  return (
    <div className="flex flex-col gap-md min-w-none" data-dna="PageHeader">
      {header}
      <Tabs label="Sections" tabs={p.sections} {...(first !== undefined && { defaultValue: first })} {...(props.onSectionChange && { onChange: props.onSectionChange })}>
        {props.children}
      </Tabs>
    </div>
  )
}
