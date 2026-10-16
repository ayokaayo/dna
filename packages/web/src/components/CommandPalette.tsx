import { CommandPaletteContract, type InputPropsOf } from "@dna/contracts"
import { use, useEffect, useRef, useState, type ReactNode } from "react"
import {
  Autocomplete,
  Collection,
  Dialog as AriaDialog,
  Header,
  Input,
  Menu as AriaMenu,
  MenuItem,
  MenuSection,
  Modal,
  ModalOverlay,
  SearchField,
  useFilter,
} from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { ShellContext } from "../lib/shell.ts"
import { CommandPaletteContext } from "../lib/palette.ts"
import { ICONS } from "./Icon.tsx"
import { Kbd } from "./Kbd.tsx"

export type CommandPaletteProps = InputPropsOf<typeof CommandPaletteContract> & {
  /** What opens it besides ⌘K: the app's SearchBar, or a button. */
  trigger?: ReactNode
  onRun?: (id: string) => void
  /** Called instead of following a command's href, for in-app routing. */
  onNavigate?: (id: string) => void
  onOpenChange?: (open: boolean) => void
}

const row = [
  "flex items-center gap-sm min-h-control-md px-sm py-2xs rounded-md cursor-default outline-none no-underline",
  "font-text text-label-md text-fg-default",
  "data-focused:bg-bg-neutral data-hovered:bg-bg-neutral data-pressed:bg-bg-neutral-hover data-disabled:text-fg-disabled",
].join(" ")

/**
 * ⌘K opens a field over the page with results in groups. The field keeps focus while the arrows move through
 * the results; Enter goes to the page or runs the command. A SearchBar given as the trigger opens it too.
 */
export function CommandPalette(props: CommandPaletteProps) {
  const p = parseProps(CommandPaletteContract, props)
  const shell = use(ShellContext)
  const [isOpen, setIsOpen] = useState(p.defaultOpen)
  const { contains } = useFilter({ sensitivity: "base" })
  const setOpen = (open: boolean) => {
    setIsOpen(open)
    props.onOpenChange?.(open)
  }
  const latest = useRef(setOpen)
  latest.current = setOpen
  const openRef = useRef(isOpen)
  openRef.current = isOpen

  useEffect(() => {
    if (!p.shortcut) return
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return
      e.preventDefault()
      latest.current(!openRef.current)
    }
    // The visible drawer takes priority over the desktop sidebar beneath it.
    const capture = Boolean(shell?.inDrawer)
    window.addEventListener("keydown", onKey, capture)
    return () => window.removeEventListener("keydown", onKey, capture)
  }, [p.shortcut, shell?.inDrawer])

  // A command is found by its label or any of its keywords.
  const words = new Map(p.groups.flatMap((g) => g.items.map((i) => [i.label, [i.label, ...(i.keywords ?? [])]] as const)))
  const filter = (text: string, input: string) => (words.get(text) ?? [text]).some((w) => contains(w, input))
  const Glass = ICONS.search
  const sections = p.groups.map((g) => ({ id: g.label, ...g }))

  return (
    <CommandPaletteContext value={{ open: () => setOpen(true), label: p.label, shortcut: p.shortcut }}>
      {props.trigger}
      <ModalOverlay
        isDismissable
        isOpen={isOpen}
        onOpenChange={setOpen}
        className="motion-fade fixed inset-none z-(--dna-layer-modal) flex justify-center items-start px-md pt-3xl bg-overlay-scrim"
      >
        <Modal className="motion-pop flex flex-col w-full max-w-dialog-lg max-h-dialog-lg bg-bg-raised text-fg-default stroke border-border-default rounded-xl shadow-overlay outline-none overflow-hidden">
          <AriaDialog aria-label={p.label} className="flex flex-col min-h-none outline-none" data-dna="CommandPalette">
            <Autocomplete filter={filter}>
              <SearchField aria-label={p.placeholder} autoFocus className="flex items-center gap-sm h-bar-md px-md rule-bottom shrink-0">
                <Glass aria-hidden className="size-icon-lg shrink-0 text-fg-muted" size="1em" />
                <Input
                  placeholder={p.placeholder}
                  className="flex-1 min-w-none h-full bg-transparent outline-none border-none font-text text-body-md text-fg-default placeholder:text-fg-muted"
                />
                <span aria-hidden className="shrink-0">
                  <Kbd keys={["esc"]} />
                </span>
              </SearchField>
              <div role="region" aria-label={`${p.label} results`} tabIndex={0} className="palette-results overflow-y-auto min-h-none">
                <AriaMenu
                  aria-label={p.label}
                  items={sections}
                  onAction={(key) => {
                    const item = p.groups.flatMap((g) => g.items).find((i) => i.id === key)
                    if (!item) return
                    setOpen(false)
                    shell?.closeNav()
                    if (item.href) props.onNavigate?.(item.id)
                    else props.onRun?.(item.id)
                  }}
                  renderEmptyState={() => <div className="px-md py-lg font-text text-label-md text-fg-muted text-center">{p.emptyLabel}</div>}
                  className="flex flex-col gap-xs p-xs outline-none"
                >
                  {(section) => (
                    <MenuSection id={section.id} className="flex flex-col gap-3xs">
                      <Header className="px-sm pt-xs pb-3xs font-text text-label-sm text-fg-muted">{section.label}</Header>
                      <Collection items={section.items}>
                        {(item) => {
                          const Glyph = item.icon ? ICONS[item.icon] : null
                          return (
                            <MenuItem
                              id={item.id}
                              textValue={item.label}
                              isDisabled={item.isDisabled}
                              {...(item.href && !props.onNavigate && { href: item.href })}
                              className={row}
                            >
                              {Glyph && <Glyph aria-hidden className="size-icon-md shrink-0 text-fg-muted" size="1em" />}
                              <span className="flex flex-col flex-1 min-w-none">
                                <span className="truncate">{item.label}</span>
                                {item.description && <span className="truncate text-label-sm text-fg-muted">{item.description}</span>}
                              </span>
                              {item.shortcut && <Kbd keys={item.shortcut} />}
                            </MenuItem>
                          )
                        }}
                      </Collection>
                    </MenuSection>
                  )}
                </AriaMenu>
              </div>
            </Autocomplete>
            <div aria-hidden className="flex items-center gap-md h-control-md px-md rule-top shrink-0 font-text text-label-sm text-fg-muted">
              <span className="flex items-center gap-2xs">
                <Kbd keys={["up"]} />
                <Kbd keys={["down"]} />
                to move
              </span>
              <span className="flex items-center gap-2xs">
                <Kbd keys={["enter"]} />
                to open
              </span>
            </div>
          </AriaDialog>
        </Modal>
      </ModalOverlay>
    </CommandPaletteContext>
  )
}
