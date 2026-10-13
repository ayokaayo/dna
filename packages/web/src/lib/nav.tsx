import type { PropsOf, TopNavContract } from "@dna/contracts"
import type { DOMAttributes, ReactElement, ReactNode } from "react"
import { Focusable, Tooltip, TooltipTrigger, type FocusableElement } from "react-aria-components"
import { CounterMark } from "../components/Counter.tsx"
import { ICONS } from "../components/Icon.tsx"

type Item = PropsOf<typeof TopNavContract>["items"][number]
type Face = Pick<Item, "label" | "icon" | "count" | "badge">

/** How long the pointer rests on a collapsed row before its label shows, as for Tooltip. */
const TOOLTIP_DELAY_MS = 600

/**
 * What a navigation row shows: its icon, its label, then its count and tag. `extra` wraps the count and tag
 * (a collapsed sidebar hides them); `end` follows, such as a section's chevron.
 */
export function NavFace({ item, extra = "", end }: { item: Face; extra?: string; end?: ReactNode }) {
  const Glyph = item.icon ? ICONS[item.icon] : null
  return (
    <>
      {Glyph && <Glyph aria-hidden data-nav-icon="" className="size-icon-md shrink-0" size="1em" />}
      <span className="flex-1 truncate min-w-none text-start">{item.label}</span>
      {(item.count !== undefined || item.badge) && (
        <span className={`flex items-center gap-2xs shrink-0 ${extra}`}>
          {item.count !== undefined && (
            <>
              <CounterMark value={item.count} />
              <span className="sr-only">{`, ${item.count}`}</span>
            </>
          )}
          {item.badge && (
            <>
              <span aria-hidden className="nav-badge font-text text-label-sm">
                {item.badge}
              </span>
              <span className="sr-only">{`, ${item.badge}`}</span>
            </>
          )}
        </span>
      )}
      {end}
    </>
  )
}

/** A label shown beside a collapsed sidebar row, which shows only its icon. */
export function RailTooltip({ label, show, children }: { label: string; show: boolean; children: ReactElement<DOMAttributes<FocusableElement>, string> }) {
  return (
    <TooltipTrigger delay={TOOLTIP_DELAY_MS} isDisabled={!show}>
      <Focusable>{children}</Focusable>
      <Tooltip
        placement="end"
        offset={8}
        className="motion-pop px-xs py-3xs bg-bg-raised stroke border-border-default shadow-overlay font-text text-label-sm text-fg-default"
      >
        {label}
      </Tooltip>
    </TooltipTrigger>
  )
}

/**
 * One destination of a Sidebar or TopNav: a plain link, marked aria-current=page when it is the page shown.
 * With onNavigate the app routes and the browser does not follow the href.
 */
export function NavLink({ item, isCurrent, className, onNavigate, onFollow, tooltip, children }: {
  item: Pick<Item, "id" | "href" | "isDisabled">
  isCurrent: boolean
  className: string
  onNavigate?: ((id: string) => void) | undefined
  /** Called on any pick, routed or followed, such as to close the drawer it sits in. */
  onFollow?: (() => void) | undefined
  /** In a collapsed sidebar: the label shown beside the icon on hover and focus. */
  tooltip?: { label: string; show: boolean } | undefined
  children: ReactNode
}) {
  if (item.isDisabled) {
    return (
      <a role="link" aria-disabled="true" className={className} data-nav-link="">
        {children}
      </a>
    )
  }
  const link = (
    <a
      href={item.href}
      {...(isCurrent && { "aria-current": "page" as const })}
      onClick={(e) => {
        onFollow?.()
        if (!onNavigate) return
        e.preventDefault()
        onNavigate(item.id)
      }}
      className={className}
      data-nav-link=""
    >
      {children}
    </a>
  )
  return tooltip ? <RailTooltip {...tooltip}>{link}</RailTooltip> : link
}
