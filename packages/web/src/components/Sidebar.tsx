import { SidebarContract, type InputPropsOf } from "@dna/contracts"
import { use, useId, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { NavLink } from "../lib/nav.tsx"
import { ShellContext } from "../lib/shell.ts"

export type SidebarProps = InputPropsOf<typeof SidebarContract> & {
  /** Pinned to the bottom: an account row, a help link or a button. */
  footer?: ReactNode
  /** Called instead of following an item's href, for in-app routing. */
  onNavigate?: (id: string) => void
}

/**
 * An app's navigation down the side: groups of links, each group a list named by its small label, the current
 * page filled and marked with a bar. The footer sits at the bottom however short the list.
 */
export function Sidebar(props: SidebarProps) {
  const p = parseProps(SidebarContract, props)
  const id = useId()
  const shell = use(ShellContext)
  return (
    <nav aria-label={p.label} className="flex flex-col gap-lg h-full min-w-none p-sm text-fg-default" data-dna="Sidebar">
      <div className="flex flex-col gap-md flex-1 min-w-none">
        {p.groups.map((g, i) => (
          <div key={i} className="flex flex-col gap-3xs min-w-none">
            {g.label && (
              <span id={`${id}-${i}`} className="px-sm py-2xs font-text text-label-sm text-fg-muted">
                {g.label}
              </span>
            )}
            <ul className="flex flex-col gap-3xs list-none min-w-none" {...(g.label && { "aria-labelledby": `${id}-${i}` })}>
              {g.items.map((item) => (
                <li key={item.id} className="flex min-w-none">
                  <NavLink
                    item={item}
                    isCurrent={item.id === p.current}
                    className="nav-link motion-colors flex flex-1 items-center gap-xs h-control-md min-w-none px-sm rounded-md font-text text-label-md"
                    onNavigate={props.onNavigate}
                    onFollow={shell?.closeNav}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {props.footer && <div className="flex flex-col gap-2xs pt-sm border-t border-border-default min-w-none">{props.footer}</div>}
    </nav>
  )
}
