import { TopNavContract, type InputPropsOf } from "@dna/contracts"
import { use, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { NavFace, NavLink } from "../lib/nav.tsx"
import { ShellContext } from "../lib/shell.ts"
import { Button } from "./Button.tsx"

export type TopNavProps = InputPropsOf<typeof TopNavContract> & {
  /** At the end of the bar: icon buttons, a menu, an avatar. */
  actions?: ReactNode
  /** Called instead of following an item's href, for in-app routing. */
  onNavigate?: (id: string) => void
}

/**
 * The bar along the top of an app, as tall as a sidebar's header (size.bar.md) so their lines meet: the
 * product's name or the section's title, its top-level links with the current one underlined, and actions at
 * the end. Below the medium size class the links move to a second row that scrolls sideways. Inside an
 * AppShell with a sidebar, a narrow screen adds the Menu button that opens it.
 */
export function TopNav(props: TopNavProps) {
  const p = parseProps(TopNavContract, props)
  const shell = use(ShellContext)
  return (
    <nav aria-label={p.label} className="top-nav bg-bg-surface rule-bottom text-fg-default" data-dna="TopNav">
      <EnclosedContext value>
        <div className="flex flex-wrap items-center gap-x-md px-md min-w-none">
          <div className="top-nav-lead flex items-center gap-xs top-nav-row min-w-none">
            {shell && (
              <span className="app-shell-menu">
                <Button label="Open navigation" hideLabel iconStart="menu" variant="tertiary" onPress={shell.openNav} />
              </span>
            )}
            {p.brand && (
              <a href={p.brand.href} className="top-nav-brand font-heading text-heading-sm truncate rounded-sm">
                {p.brand.name}
              </a>
            )}
            {p.title && <span className="font-text text-body-md truncate min-w-none">{p.title}</span>}
          </div>
          <ul className="top-nav-items flex flex-1 items-stretch self-stretch list-none min-w-none">
            {p.items.map((item) => (
              <li key={item.id} className="flex shrink-0">
                <NavLink
                  item={item}
                  isCurrent={item.id === p.current}
                  className="top-nav-link motion-colors flex items-center gap-2xs top-nav-row px-sm whitespace-nowrap font-text text-label-md"
                  onNavigate={props.onNavigate}
                >
                  <NavFace item={item} />
                </NavLink>
              </li>
            ))}
          </ul>
          {props.actions && <div className="flex items-center gap-2xs top-nav-row ms-auto">{props.actions}</div>}
        </div>
      </EnclosedContext>
    </nav>
  )
}
