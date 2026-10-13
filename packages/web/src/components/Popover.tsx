import { PopoverContract, type InputPropsOf } from "@dna/contracts"
import { Children, isValidElement, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import {
  Autocomplete,
  Dialog as AriaDialog,
  Input,
  Menu as AriaMenu,
  MenuItem,
  OverlayArrow,
  Popover as AriaPopover,
  Button as AriaButton,
  DialogTrigger,
  SearchField,
  Separator,
  SubmenuTrigger,
  useFilter,
} from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { GhostView } from "../lib/ghost.tsx"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"

export type PopoverProps = InputPropsOf<typeof PopoverContract> & {
  /** What opens it: a Button, an Avatar, or for context and hover anything on the page. */
  trigger: ReactNode
  /** Content at the top of the panel. */
  children?: ReactNode
  onSelect?: (id: string) => void
  onAction?: (id: string) => void
  onOpenChange?: (open: boolean) => void
}

/** How long the pointer rests before a hover popover opens, as for Tooltip, and the grace to reach the panel. */
const HOVER_OPEN_MS = 600
const HOVER_CLOSE_MS = 200

const PLACEMENT = { bottom: "bottom", top: "top", start: "start", end: "end" } as const

const row = [
  "flex items-center gap-xs min-h-control-md px-sm py-2xs rounded-md cursor-default outline-none",
  "font-text text-label-md text-fg-default",
  "data-hovered:bg-bg-neutral data-focused:bg-bg-neutral data-selected:bg-bg-neutral data-pressed:bg-bg-neutral-hover",
  "data-disabled:text-fg-disabled",
].join(" ")

/**
 * A panel that opens from its trigger with an arrow pointing back: content, then a search that filters a list
 * (the chosen option checked), then actions under a line. press: an account switcher. context: a context menu
 * at the pointer. hover: a rich tooltip that stays while the pointer moves into it.
 */
export function Popover(props: PopoverProps) {
  const p = parseProps(PopoverContract, props)
  const [isOpen, setIsOpen] = useState(p.defaultOpen)
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null)
  const anchor = useRef<HTMLSpanElement>(null)
  const pointRef = useRef<HTMLSpanElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const { contains } = useFilter({ sensitivity: "base" })
  useEffect(() => () => clearTimeout(timer.current), [])

  const setOpen = (open: boolean) => {
    clearTimeout(timer.current)
    setIsOpen(open)
    props.onOpenChange?.(open)
  }
  const later = (open: boolean) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(open), open ? HOVER_OPEN_MS : HOVER_CLOSE_MS)
  }
  const Check = ICONS.check
  const Glass = ICONS.search
  const Chevron = ICONS["chevron-right"]

  const optionsMenu = p.options && p.options.length > 0 && (
    <AriaMenu
      aria-label={p.label}
      selectionMode="single"
      selectedKeys={p.selected ? [p.selected] : []}
      onAction={(key) => {
        props.onSelect?.(String(key))
        setOpen(false)
      }}
      renderEmptyState={() => <div className="px-sm py-xs font-text text-label-md text-fg-muted">{p.emptyLabel}</div>}
      className="flex flex-col gap-3xs p-xs max-h-dialog-sm overflow-y-auto outline-none"
      {...(!p.search && { autoFocus: "first" as const })}
    >
      {p.options.map((o) => {
        const Glyph = o.icon ? ICONS[o.icon] : null
        return (
          <MenuItem key={o.id} id={o.id} textValue={o.label} isDisabled={o.isDisabled} className={row}>
            {({ isSelected }) => (
              <>
                {Glyph && <Glyph aria-hidden className="size-icon-md shrink-0 text-fg-muted" size="1em" />}
                <span className="flex flex-col flex-1 min-w-none">
                  <span className="truncate">{o.label}</span>
                  {o.description && <span className="truncate text-label-sm text-fg-muted">{o.description}</span>}
                </span>
                {isSelected && <Check aria-hidden className="size-icon-md shrink-0" size="1em" />}
              </>
            )}
          </MenuItem>
        )
      })}
    </AriaMenu>
  )

  const panel = (
    <AriaDialog aria-label={p.label} className="flex flex-col min-w-none outline-none" data-dna="PopoverPanel">
      <EnclosedContext value>
        {props.children && <div className="flex flex-col gap-xs p-md min-w-none">{props.children}</div>}
        {p.search ? (
          <Autocomplete filter={contains}>
            <SearchField aria-label={p.search.placeholder} autoFocus className="flex items-center gap-xs h-control-lg px-md rule-bottom">
              <Glass aria-hidden className="size-icon-md shrink-0 text-fg-muted" size="1em" />
              <Input placeholder={p.search.placeholder} className="flex-1 min-w-none h-full bg-transparent outline-none border-none font-text text-body-md text-fg-default placeholder:text-fg-muted" />
            </SearchField>
            {optionsMenu}
          </Autocomplete>
        ) : (
          optionsMenu
        )}
        {p.actions && p.actions.length > 0 && (
          <>
            {(optionsMenu || props.children) && <Separator className="w-full shrink-0 border-none h-(--dna-border-width-default) bg-border-default" />}
            <AriaMenu
              aria-label={`${p.label} actions`}
              onAction={(key) => {
                props.onAction?.(String(key))
                setOpen(false)
              }}
              className="flex flex-col gap-3xs p-xs outline-none"
              {...(!optionsMenu && { autoFocus: "first" as const })}
            >
              {p.actions.map((a) => {
                const Glyph = a.icon ? ICONS[a.icon] : null
                const item = (
                  <MenuItem key={a.id} id={a.id} textValue={a.label} isDisabled={a.isDisabled} className={`${row} ${a.variant === "danger" ? "text-fg-danger" : ""}`}>
                    {Glyph && <Glyph aria-hidden className="size-icon-md shrink-0" size="1em" />}
                    <span className="flex-1 truncate">{a.label}</span>
                    {a.items && <Chevron aria-hidden className="size-icon-sm shrink-0 text-fg-muted" size="1em" />}
                  </MenuItem>
                )
                if (!a.items) return item
                // A submenu opens beside its action, on hover, Right arrow or Enter.
                return (
                  <SubmenuTrigger key={a.id}>
                    {item}
                    <AriaPopover offset={-4} className="motion-pop bg-bg-raised stroke border-border-default rounded-lg shadow-overlay outline-none min-w-(--trigger-width) max-w-dialog-sm">
                      <AriaMenu
                        aria-label={a.label}
                        onAction={(key) => {
                          props.onAction?.(String(key))
                          setOpen(false)
                        }}
                        className="flex flex-col gap-3xs p-xs max-h-dialog-sm overflow-y-auto outline-none"
                      >
                        {a.items.map((sub) => {
                          const SubGlyph = sub.icon ? ICONS[sub.icon] : null
                          return (
                            <MenuItem key={sub.id} id={sub.id} textValue={sub.label} isDisabled={sub.isDisabled} className={row}>
                              {SubGlyph && <SubGlyph aria-hidden className="size-icon-md shrink-0" size="1em" />}
                              <span className="flex-1 truncate">{sub.label}</span>
                            </MenuItem>
                          )
                        })}
                      </AriaMenu>
                    </AriaPopover>
                  </SubmenuTrigger>
                )
              })}
            </AriaMenu>
          </>
        )}
      </EnclosedContext>
    </AriaDialog>
  )

  const popover = (
    <AriaPopover
      {...(p.openOn !== "press" && { triggerRef: p.openOn === "context" && point ? pointRef : anchor })}
      isOpen={isOpen}
      onOpenChange={setOpen}
      isNonModal={p.openOn === "hover"}
      placement={p.openOn === "context" ? "bottom start" : PLACEMENT[p.placement]}
      offset={p.arrow && p.openOn !== "context" ? 10 : 4}
      className={`motion-pop flex flex-col bg-bg-raised stroke border-border-default rounded-lg shadow-overlay outline-none ${p.options ? "w-dialog-sm" : "min-w-(--trigger-width)"} max-w-dialog-sm`}
      {...(p.openOn === "hover" && { onPointerEnter: () => clearTimeout(timer.current), onPointerLeave: () => later(false) })}
    >
      {p.arrow && p.openOn !== "context" && (
        <OverlayArrow className="popover-arrow">
          <svg width={12} height={12} viewBox="0 0 12 12" aria-hidden>
            <path d="M0 0 L6 6 L12 0" />
          </svg>
        </OverlayArrow>
      )}
      {panel}
    </AriaPopover>
  )

  const [child] = Children.toArray(props.trigger)
  if (!child) throw new Error("<Popover> needs a trigger")
  if (p.openOn === "press") {
    // A Button opens it itself, and a loading ghost stays inert; anything else (an avatar, a name) is wrapped in a plain button.
    const trigger =
      isValidElement(child) && (child.type === Button || child.type === GhostView) ? (
        child
      ) : (
        <AriaButton aria-label={p.label} className="popover-trigger inline-flex max-w-full cursor-pointer rounded-full">
          {child}
        </AriaButton>
      )
    return (
      <span ref={anchor} className="inline-flex max-w-full" data-dna="Popover">
        <DialogTrigger isOpen={isOpen} onOpenChange={setOpen}>
          {trigger}
          {popover}
        </DialogTrigger>
      </span>
    )
  }
  if (p.openOn === "hover") {
    return (
      <span
        ref={anchor}
        className="inline-flex max-w-full"
        data-dna="Popover"
        onPointerEnter={(e) => e.pointerType !== "touch" && later(true)}
        onPointerLeave={(e) => e.pointerType !== "touch" && later(false)}
        onFocus={() => setOpen(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && later(false)}
        onKeyDown={(e) => e.key === "Escape" && isOpen && setOpen(false)}
      >
        {child}
        {popover}
      </span>
    )
  }
  // context: the menu opens at the pointer, or under the focused element from the keyboard.
  const openFromKeys = (e: KeyboardEvent) => {
    if (e.key !== "ContextMenu" && !(e.shiftKey && e.key === "F10")) return
    e.preventDefault()
    setPoint(null)
    setOpen(true)
  }
  return (
    <span
      ref={anchor}
      className="relative flex flex-col min-w-none"
      data-dna="Popover"
      onContextMenu={(e) => {
        e.preventDefault()
        const box = e.currentTarget.getBoundingClientRect()
        setPoint({ x: e.clientX - box.left, y: e.clientY - box.top })
        setOpen(true)
      }}
      onKeyDown={openFromKeys}
    >
      {child}
      {point && <span ref={pointRef} aria-hidden className="absolute size-none" style={{ left: point.x, top: point.y }} />}
      {popover}
    </span>
  )
}
