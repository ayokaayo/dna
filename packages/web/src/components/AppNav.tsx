import { AppNavContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { Link as AriaLink, Tooltip as AriaTooltip, TooltipTrigger } from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { CounterMark } from "./Counter.tsx"
import { ICONS } from "./Icon.tsx"

export type AppNavProps = InputPropsOf<typeof AppNavContract> & {
  /** Fires for every item; items without an href only fire this. */
  onNavigate?: (id: string) => void
  /** Pinned to the bottom: the signed-in person or a settings control. */
  footer?: ReactNode
}

type Item = ReturnType<typeof AppNavContract.props.parse>["groups"][number]["items"][number]

const tooltip = "motion-pop px-xs py-3xs bg-bg-raised stroke border-border-default shadow-overlay font-text text-label-sm text-fg-default"

/**
 * The app's sidebar. Items are links (React Aria Link, so presses and keyboard behave alike); the current one has
 * aria-current=page. Collapsed, labels become hints and stay as each link's name.
 */
export function AppNav(props: AppNavProps) {
  const p = parseProps(AppNavContract, props)
  const item = (it: Item) => {
    const Glyph = ICONS[it.icon]
    const current = it.id === p.current
    const link = (
      <AriaLink
        className="app-nav-item motion-colors flex items-center gap-sm h-control-md px-sm font-text text-label-md"
        {...(current && { "aria-current": "page" as const })}
        {...(p.collapsed && { "aria-label": it.count !== undefined ? `${it.label}, ${it.count}` : it.label })}
        isDisabled={it.isDisabled}
        data-current={current ? "" : undefined}
        {...defined({ href: it.href })}
        onPress={() => props.onNavigate?.(it.id)}
      >
        <Glyph aria-hidden className="size-icon-lg shrink-0" size="1em" />
        {!p.collapsed && <span className="flex-1 min-w-none truncate">{it.label}</span>}
        {!p.collapsed && it.count !== undefined && (
          <>
            <CounterMark value={it.count} tone={current ? "surface" : "neutral"} />
            <span className="sr-only">, {it.count}</span>
          </>
        )}
        {p.collapsed && it.count !== undefined && <span aria-hidden className="app-nav-dot" />}
      </AriaLink>
    )
    return (
      <li key={it.id}>
        {p.collapsed ? (
          <TooltipTrigger delay={300}>
            {link}
            <AriaTooltip placement="end" offset={8} className={tooltip}>
              {it.label}
            </AriaTooltip>
          </TooltipTrigger>
        ) : (
          link
        )}
      </li>
    )
  }
  return (
    <nav
      aria-label={p.label}
      className={`app-nav flex flex-col gap-lg h-full py-md px-sm bg-bg-surface ${p.collapsed ? "app-nav-collapsed" : "app-nav-wide"}`}
      data-dna="AppNav"
    >
      <div className={`flex flex-col gap-3xs ${p.collapsed ? "items-center" : "px-sm"}`}>
        <span className="font-heading text-heading-sm text-fg-default truncate">{p.collapsed ? p.product.name.slice(0, 1) : p.product.name}</span>
        {p.collapsed && <span className="sr-only">{p.product.name}</span>}
        {!p.collapsed && p.product.detail && <span className="font-text text-label-sm text-fg-muted truncate">{p.product.detail}</span>}
      </div>
      <div className="flex flex-col gap-md flex-1 min-h-none overflow-y-auto">
        {p.groups.map((g) => (
          <div key={g.id} role="group" className="flex flex-col gap-2xs" {...(g.label && { "aria-label": g.label })}>
            {g.label && !p.collapsed && <span aria-hidden className="px-sm font-text text-label-sm text-fg-subtle">{g.label}</span>}
            <ul className="flex flex-col gap-3xs list-none">{g.items.map(item)}</ul>
          </div>
        ))}
      </div>
      {props.footer && <div className="flex flex-col gap-xs app-nav-foot pt-sm">{props.footer}</div>}
    </nav>
  )
}
