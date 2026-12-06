import { ListContract, type InputPropsOf } from "@dna/contracts"
import { Children, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"

export type ListProps = InputPropsOf<typeof ListContract> & { children: ReactNode }

/** Rows with one stroke between them; boxed adds the surface, edge and corners. */
export function List(props: ListProps) {
  const p = parseProps(ListContract, props)
  const box = p.boxed ? "bg-bg-surface stroke border-border-default rounded-md overflow-hidden" : ""
  return (
    <ul aria-label={p.label} className={`flex flex-col min-w-none list-none ${box}`} data-dna="List">
      <EnclosedContext value>
        {Children.toArray(props.children).map((child, i) => (
          <li key={i} className={i > 0 ? "border-solid border-0 border-t-(length:--dna-border-width-default) border-border-default" : ""}>
            {child}
          </li>
        ))}
      </EnclosedContext>
    </ul>
  )
}
