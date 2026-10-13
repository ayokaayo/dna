import { AppShellContract, type InputPropsOf } from "@dna/contracts"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { Dialog as AriaDialog, Modal, ModalOverlay } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { ShellContext } from "../lib/shell.ts"
import { Button } from "./Button.tsx"

export type AppShellProps = InputPropsOf<typeof AppShellContract> & {
  /** The top bar: a TopNav. */
  header?: ReactNode
  /** The side navigation: a Sidebar. A drawer on narrow screens. */
  sidebar?: ReactNode
  /** The screen. */
  children?: ReactNode
}

/** The breakpoint.expanded token, written out like the CSS container queries that use it. */
const EXPANDED = 840

/**
 * The frame an app's screens live in: the top bar across, the sidebar down the side and the screen in the
 * main landmark. The shell measures itself, not the window, so it reflows inside any container: below the
 * expanded size class the sidebar leaves the page and the top bar's Menu button opens it as a drawer.
 */
export function AppShell(props: AppShellProps) {
  const p = parseProps(AppShellContract, props)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const shell = useMemo(() => (props.sidebar ? { openNav: () => setOpen(true), closeNav: () => setOpen(false) } : null), [props.sidebar])

  // Widening past the drawer's size class closes it, since the sidebar is back on the page.
  useEffect(() => {
    const el = ref.current
    if (!el || !open || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => entry && entry.contentRect.width >= EXPANDED && setOpen(false))
    observer.observe(el)
    return () => observer.disconnect()
  }, [open])

  return (
    <ShellContext value={shell}>
      <div ref={ref} className="app-shell h-full min-w-none bg-bg-canvas text-fg-default" data-dna="AppShell">
        <div className="app-shell-grid" {...(props.sidebar && { "data-sidebar": "" })}>
          {props.header && <div className="app-shell-header min-w-none">{props.header}</div>}
          {props.sidebar && <div className="app-shell-sidebar min-w-none bg-bg-surface rule-end">{props.sidebar}</div>}
          <main aria-label={p.contentLabel} className="app-shell-main min-w-none p-lg">
            {props.children}
          </main>
        </div>
      </div>
      {props.sidebar && (
        <ModalOverlay isOpen={open} onOpenChange={setOpen} isDismissable className="motion-fade backdrop-blur-overlay fixed inset-none z-(--dna-layer-modal) bg-overlay-scrim">
          <Modal className="motion-drawer fixed inset-y-none start-none flex w-sidebar-md max-w-full bg-bg-surface shadow-overlay outline-none">
            <AriaDialog aria-label="Navigation" className="flex flex-col flex-1 min-w-none overflow-y-auto outline-none" data-dna="AppShellDrawer">
              {/* Escape and the scrim close it too; the button is for touch and screen reader users. */}
              <div className="flex justify-end px-sm pt-sm">
                <EnclosedContext value>
                  <Button label="Close navigation" hideLabel iconStart="x" variant="tertiary" onPress={() => setOpen(false)} />
                </EnclosedContext>
              </div>
              {props.sidebar}
            </AriaDialog>
          </Modal>
        </ModalOverlay>
      )}
    </ShellContext>
  )
}
