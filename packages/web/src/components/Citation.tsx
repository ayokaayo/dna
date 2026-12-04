import { CitationContract, type InputPropsOf } from "@dna/contracts"
import { Link as AriaLink } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"

export type CitationProps = InputPropsOf<typeof CitationContract>

const mark = "inline-block min-w-[1.5em] px-3xs ms-3xs rounded-sm bg-bg-neutral font-text text-label-sm text-center tabular-nums text-fg-muted"

/** A small numbered mark after a claim. With an href it is a link to the source, named by the source's title. */
export function Citation(props: CitationProps) {
  const p = parseProps(CitationContract, props)
  const name = p.title ?? `Source ${p.n}`
  if (!p.href) {
    return (
      <span className={mark} data-dna="Citation">
        <span aria-hidden>{p.n}</span>
        <span className="sr-only">{`, ${name}`}</span>
      </span>
    )
  }
  return (
    <AriaLink href={p.href} aria-label={name} className={`citation motion-colors ${mark}`} data-dna="Citation">
      <span aria-hidden>{p.n}</span>
    </AriaLink>
  )
}
