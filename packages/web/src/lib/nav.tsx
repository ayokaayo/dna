import type { PropsOf, TopNavContract } from "@dna/contracts"
import { CounterMark } from "../components/Counter.tsx"
import { ICONS } from "../components/Icon.tsx"

type Item = PropsOf<typeof TopNavContract>["items"][number]

/**
 * One destination of a Sidebar or TopNav: a plain link, marked aria-current=page when it is the page shown.
 * With onNavigate the app routes and the browser does not follow the href.
 */
export function NavLink({ item, isCurrent, className, onNavigate, onFollow }: {
  item: Item
  isCurrent: boolean
  className: string
  onNavigate?: ((id: string) => void) | undefined
  /** Called on any pick, routed or followed, such as to close the drawer it sits in. */
  onFollow?: (() => void) | undefined
}) {
  const Glyph = item.icon ? ICONS[item.icon] : null
  const face = (
    <>
      {Glyph && <Glyph aria-hidden className="size-icon-md shrink-0" size="1em" />}
      <span className="truncate min-w-none">{item.label}</span>
      {item.count !== undefined && (
        <>
          <CounterMark value={item.count} />
          <span className="sr-only">{`, ${item.count}`}</span>
        </>
      )}
    </>
  )
  if (item.isDisabled) {
    return (
      <a role="link" aria-disabled="true" className={className} data-nav-link="">
        {face}
      </a>
    )
  }
  return (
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
      {face}
    </a>
  )
}
