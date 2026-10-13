import { SourcesContract, type InputPropsOf } from "@dna/contracts"
import { useId } from "react"
import { Link as AriaLink } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"

export type SourcesProps = InputPropsOf<typeof SourcesContract>

/** Numbered links with their site; the number is drawn in a small box, the list already counts for screen readers. */
export function Sources(props: SourcesProps) {
  const p = parseProps(SourcesContract, props)
  const id = useId()
  return (
    <div className="flex flex-col gap-xs min-w-none" data-dna="Sources">
      <p id={id} className="font-text text-label-sm text-fg-muted">{p.label}</p>
      <ol aria-labelledby={id} className="flex flex-col gap-2xs m-none p-none list-none">
        {p.items.map((s, i) => (
          <li key={s.id} className="flex items-baseline gap-xs min-w-none font-text text-body-sm">
            <span aria-hidden className="shrink-0 min-w-[2.5ch] px-3xs text-center rounded-sm bg-bg-neutral text-label-sm tabular-nums text-fg-muted">{i + 1}</span>
            <AriaLink href={s.href} className="link min-w-none truncate text-fg-default">
              <span data-link-label="">{s.title}</span>
            </AriaLink>
            {s.site && <span className="shrink-0 truncate text-fg-muted">{s.site}</span>}
          </li>
        ))}
      </ol>
    </div>
  )
}
