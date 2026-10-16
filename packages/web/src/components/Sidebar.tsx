import { SidebarContract, type InputPropsOf, type PropsOf } from "@dna/contracts"
import { use, useEffect, useId, useState, type FocusEvent, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { NavFace, NavLink, RailTooltip } from "../lib/nav.tsx"
import { ShellContext, SidebarContext } from "../lib/shell.ts"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"

export type SidebarProps = InputPropsOf<typeof SidebarContract> & {
  /** The bar at the top: the account or workspace switcher. */
  header?: ReactNode
  /** A SearchBar above the groups. */
  search?: ReactNode
  /** Quick actions and short status in the bottom bar, beside the collapse button. */
  footer?: ReactNode
  /** Called instead of following an item's href, for in-app routing. */
  onNavigate?: (id: string) => void
  /** Controlled collapsed state. */
  collapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
}

type Parsed = PropsOf<typeof SidebarContract>
type Row = Parsed["groups"][number]["items"][number]

// The browser's storage can be missing or refuse (private windows, blocked site data): then nothing is remembered.
const recall = (key: string) => {
  try {
    const v = window.localStorage.getItem(key)
    return v === "collapsed" || v === "expanded" ? v : null
  } catch {
    return null
  }
}
const keep = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Not remembered; the sidebar still works.
  }
}

const row = "sidebar-row nav-link motion-colors flex w-full items-center gap-sm h-nav-md min-w-none rounded-md font-text text-label-md whitespace-nowrap"

/**
 * An app's navigation down the side, after Cloudflare's dashboard: a header bar, an optional search, groups of
 * rows, sections that open along a guide line, and a bottom bar with the collapse button and quick actions.
 * Collapsed, it is a rail of icons whose labels show in tooltips; with `peek`, hovering the rail opens it over
 * the page. Width and motion come from the size.sidebar, duration.layout and easing.layout tokens.
 */
export function Sidebar(props: SidebarProps) {
  const p = parseProps(SidebarContract, props)
  const id = useId()
  const shell = use(ShellContext)
  const storeKey = p.rememberAs && `dna.sidebar.${p.rememberAs}`
  const [ownCollapsed, setOwnCollapsed] = useState(() => {
    const saved = storeKey ? recall(storeKey) : null
    return saved === null ? p.defaultCollapsed : saved === "collapsed"
  })
  const [peeking, setPeeking] = useState(false)
  // In the drawer the sidebar is always open; the drawer itself is what closes.
  const canCollapse = p.collapsible && !shell?.inDrawer
  const collapsed = canCollapse && (props.collapsed ?? ownCollapsed)
  const rail = collapsed && !peeking
  const setCollapsed = (next: boolean) => {
    setOwnCollapsed(next)
    setPeeking(false)
    props.onCollapsedChange?.(next)
    if (storeKey) keep(storeKey, next ? "collapsed" : "expanded")
  }
  // A section starts open when asked to, or when it holds the current page.
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(p.groups.flatMap((g) => g.items.filter((i) => i.items && (i.defaultOpen || i.items.some((s) => s.id === p.current))).map((i) => i.id))),
  )
  useEffect(() => {
    const section = p.groups.flatMap(group => group.items).find(item => item.items?.some(child => child.id === p.current))
    if (section) setOpen(previous => previous.has(section.id) ? previous : new Set([...previous, section.id]))
  }, [p.current])
  const toggle = (section: string) => setOpen((o) => (o.has(section) ? new Set([...o].filter((x) => x !== section)) : new Set([...o, section])))
  const peekable = p.peek && collapsed

  const renderRow = (item: Row) => {
    if (!item.items) {
      return (
        <NavLink
          item={{ id: item.id, href: item.href!, isDisabled: item.isDisabled }}
          isCurrent={item.id === p.current}
          className={row}
          onNavigate={props.onNavigate}
          onFollow={shell?.closeNav}
          tooltip={{ label: item.label, show: rail }}
        >
          <NavFace item={item} extra="sidebar-extra" />
        </NavLink>
      )
    }
    const isOpen = open.has(item.id) && !rail
    const Chevron = ICONS["chevron-right"]
    const holdsCurrent = item.items.some((s) => s.id === p.current)
    return (
      <>
        <RailTooltip label={item.label} show={rail}>
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={`${id}-${item.id}`}
            disabled={item.isDisabled}
            {...(item.isDisabled && { "aria-disabled": "true" as const })}
            // Collapsed, the section's icon opens the sidebar on that section.
            onClick={() => {
              if (rail) {
                setCollapsed(false)
                setOpen((o) => new Set([...o, item.id]))
              } else toggle(item.id)
            }}
            {...(rail && holdsCurrent && { "aria-current": "page" as const })}
            className={row}
          >
            <NavFace item={item} extra="sidebar-extra" end={<Chevron aria-hidden data-nav-chevron="" className="sidebar-extra size-icon-sm shrink-0" weight="bold" size="1em" />} />
          </button>
        </RailTooltip>
        <div id={`${id}-${item.id}`} className="sidebar-sub" {...(isOpen && { "data-open": "" })} inert={!isOpen} aria-hidden={!isOpen || undefined}>
          <ul className="sidebar-sub-list flex flex-col gap-px list-none min-h-none overflow-hidden">
            {item.items.map((sub) => (
              <li key={sub.id} className="flex min-w-none">
                <NavLink item={sub} isCurrent={sub.id === p.current} className={row} onNavigate={props.onNavigate} onFollow={shell?.closeNav}>
                  <NavFace item={sub} extra="sidebar-extra" />
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </>
    )
  }

  return (
    <SidebarContext value={{ collapsed: rail, expand: () => setCollapsed(false) }}>
      <nav
        aria-label={p.label}
        className="sidebar text-fg-default"
        data-dna="Sidebar"
        {...(collapsed && { "data-collapsed": "" })}
        {...(peekable && peeking && { "data-peeking": "" })}
      >
        <EnclosedContext value>
          <div
            className="sidebar-panel"
            {...(peekable && {
              onMouseEnter: () => setPeeking(true),
              onMouseLeave: () => setPeeking(false),
              onFocus: () => setPeeking(true),
              onBlur: (e: FocusEvent) => !e.currentTarget.contains(e.relatedTarget) && setPeeking(false),
            })}
          >
            {props.header && (
              <div className="flex items-center h-bar-md shrink-0 px-sm rule-bottom overflow-hidden min-w-none">
                {/* Collapsed, the header keeps its bar so the lines still meet, and its contents fade. */}
                <div className="sidebar-extra flex items-center gap-2xs min-w-none">{props.header}</div>
              </div>
            )}
            <div className="sidebar-scroll flex flex-col flex-1 min-h-none overflow-y-auto overflow-x-hidden py-sm">
              {props.search && <div className="flex flex-col pb-xs min-w-none">{props.search}</div>}
              {p.groups.map((g, i) => (
                <div key={i} className="sidebar-group flex flex-col min-w-none">
                  {g.label ? (
                    <div className="sidebar-label" aria-hidden={rail || undefined}>
                      <span id={`${id}-g${i}`} className="min-h-none overflow-hidden truncate font-text text-label-sm text-fg-muted">
                        {g.label}
                      </span>
                    </div>
                  ) : (
                    i > 0 && <div className="h-sm" />
                  )}
                  <ul className="flex flex-col gap-px list-none min-w-none" {...(g.label && { "aria-labelledby": `${id}-g${i}` })}>
                    {g.items.map((item) => (
                      <li key={item.id} className="flex flex-col min-w-none">
                        {renderRow(item)}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            {(canCollapse || props.footer) && (
              <div className="sidebar-foot flex items-center gap-xs h-bar-sm shrink-0 rule-top overflow-hidden min-w-none">
                {canCollapse && (
                  <Button
                    label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    hideLabel
                    iconStart="sidebar"
                    variant="tertiary"
                    onPress={() => setCollapsed(!collapsed)}
                  />
                )}
                {props.footer && <div className="sidebar-extra flex flex-1 items-center justify-end gap-xs min-w-none">{props.footer}</div>}
              </div>
            )}
          </div>
        </EnclosedContext>
      </nav>
    </SidebarContext>
  )
}
