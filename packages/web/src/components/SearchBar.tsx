import { SearchBarContract, type InputPropsOf } from "@dna/contracts"
import { use, useEffect, useRef, useState } from "react"
import { Button as AriaButton, Group, Input, SearchField } from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { RailTooltip } from "../lib/nav.tsx"
import { CommandPaletteContext } from "../lib/palette.ts"
import { ShellContext, SidebarContext } from "../lib/shell.ts"
import { tv } from "../lib/tv.ts"
import { ICONS } from "./Icon.tsx"
import { Kbd } from "./Kbd.tsx"

export type SearchBarProps = InputPropsOf<typeof SearchBarContract> & {
  onChange?: (value: string) => void
  onSubmit?: (value: string) => void
}

const field = tv({
  base: "stroke-control field motion-colors flex items-center w-full min-w-none text-fg-default cursor-text",
  variants: {
    size: {
      md: "h-control-md gap-xs px-sm rounded-md",
      lg: "h-control-lg gap-sm px-md rounded-lg shadow-raised",
    },
  },
})

const isApple = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)

/**
 * The app's search: a magnifier, the field and the ⌘K keycaps. ⌘K (Ctrl+K off Apple) focuses it from anywhere;
 * Escape clears it, then leaves it. lg sits on a soft ring for the top of a page. In a collapsed sidebar it is a
 * magnifier that opens the sidebar and puts the cursor in the field.
 */
export function SearchBar(props: SearchBarProps) {
  const p = parseProps(SearchBarContract, props)
  const input = useRef<HTMLInputElement>(null)
  const sidebar = use(SidebarContext)
  const shell = use(ShellContext)
  const palette = use(CommandPaletteContext)
  const [focusNext, setFocusNext] = useState(false)
  const [apple, setApple] = useState(true)
  const Glass = ICONS.search

  useEffect(() => setApple(isApple()), [])
  useEffect(() => {
    // Under a CommandPalette, ⌘K is the palette's.
    if (!p.shortcut || palette) return
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return
      e.preventDefault()
      if (sidebar?.collapsed) {
        sidebar.expand()
        setFocusNext(true)
      } else input.current?.focus()
    }
    const capture = Boolean(shell?.inDrawer)
    window.addEventListener("keydown", onKey, capture)
    return () => window.removeEventListener("keydown", onKey, capture)
  }, [p.shortcut, sidebar, palette, shell?.inDrawer])
  // After the sidebar opens, the field exists again: put the cursor in it.
  useEffect(() => {
    if (focusNext && !sidebar?.collapsed) {
      input.current?.focus()
      setFocusNext(false)
    }
  }, [focusNext, sidebar?.collapsed])

  if (sidebar?.collapsed) {
    return (
      <RailTooltip label={p.label} show>
        <button
          type="button"
          aria-label={p.label}
          onClick={() => {
            if (palette) return palette.open()
            sidebar.expand()
            setFocusNext(true)
          }}
          className="sidebar-row nav-link motion-colors flex w-full items-center h-nav-md rounded-md"
          data-dna="SearchBar"
        >
          <Glass aria-hidden data-nav-icon="" className="size-icon-md shrink-0" size="1em" />
        </button>
      </RailTooltip>
    )
  }

  const keys = (palette ? palette.shortcut : p.shortcut) ? (apple ? ["cmd", "K"] : ["ctrl", "K"]) : null
  const glass = <Glass aria-hidden className={`${p.size === "lg" ? "size-icon-lg" : "size-icon-md"} shrink-0 text-fg-muted`} size="1em" />
  const caps = keys && (
    <span aria-hidden className="shrink-0">
      <Kbd keys={keys} />
    </span>
  )
  // Under a CommandPalette the field is a button that opens it: same look, the placeholder as its text.
  const control = palette ? (
    <AriaButton
      aria-label={p.label}
      aria-haspopup="dialog"
      {...(keys && { "aria-keyshortcuts": apple ? "Meta+K" : "Control+K" })}
      onPress={palette.open}
      className={`${field({ size: p.size })} cursor-pointer text-start`}
      data-dna={p.size === "lg" ? undefined : "SearchBar"}
    >
      {glass}
      <span className={`flex-1 min-w-none truncate text-fg-muted ${p.size === "lg" ? "font-text text-body-md" : "font-text text-label-md"}`}>{p.placeholder ?? p.label}</span>
      {caps}
    </AriaButton>
  ) : (
    <SearchField
      aria-label={p.label}
      className="w-full min-w-none"
      {...defined({ defaultValue: p.defaultValue })}
      {...(props.onChange && { onChange: props.onChange })}
      {...(props.onSubmit && { onSubmit: (value: string) => { props.onSubmit?.(value); shell?.closeNav() } })}
      onKeyDown={(e) => {
        // Let the app's global search shortcut reach its palette while typing here.
        if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) e.continuePropagation()
        // RAC clears on the first Escape; on an empty field Escape leaves it.
        if (e.key === "Escape" && input.current?.value === "") input.current.blur()
      }}
      data-dna={p.size === "lg" ? undefined : "SearchBar"}
    >
      <Group className={field({ size: p.size })} onClick={() => input.current?.focus()}>
        {glass}
        <Input
          ref={input}
          placeholder={p.placeholder ?? p.label}
          {...(keys && { "aria-keyshortcuts": apple ? "Meta+K" : "Control+K" })}
          className={`flex-1 min-w-none h-full bg-transparent outline-none border-none placeholder:text-fg-muted ${p.size === "lg" ? "font-text text-body-md" : "font-text text-label-md"}`}
        />
        {caps}
      </Group>
    </SearchField>
  )
  if (p.size !== "lg") return control
  // The large search sits on a soft ring: a quiet band around the raised field.
  return (
    <div className="flex w-full min-w-none p-2xs rounded-xl bg-bg-neutral stroke border-border-default" data-dna="SearchBar">
      {control}
    </div>
  )
}
