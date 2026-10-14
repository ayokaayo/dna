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
 * The frame an app's screens live in. It fills its parent's height (give it the viewport) and the screen
 * scrolls on its own. beside: the sidebar runs the full height and the top bar sits beside it, so collapsing
 * the sidebar slides the bar and the screen with it. across: the bar spans the top. The shell measures itself,
 * not the window: below the expanded size class the sidebar leaves the page and the top bar's Menu button opens
 * it as a drawer.
 */
export function AppShell(props: AppShellProps) {
  const p = parseProps(AppShellContract, props)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const page = useMemo(() => (props.sidebar ? { openNav: () => setOpen(true), closeNav: () => {}, inDrawer: false } : null), [props.sidebar])
  const drawer = useMemo(() => ({ openNav: () => {}, closeNav: () => setOpen(false), inDrawer: true }), [])

  // Widening past the drawer's size class closes it, since the sidebar is back on the page.
  useEffect(() => {
    const el = ref.current
    if (!el || !open || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => entry && entry.contentRect.width >= EXPANDED && setOpen(false))
    observer.observe(el)
    return () => observer.disconnect()
  }, [open])

  const header = props.header && <div className="min-w-none">{props.header}</div>
  const main = (
    <main aria-label={p.contentLabel} className={`flex-1 min-w-none min-h-none overflow-y-auto ${p.inset === "padded" ? "p-lg" : ""}`}>
      {props.children}
    </main>
  )
  return (
    <>
      <ShellContext value={page}>
        <div ref={ref} className="app-shell h-full min-w-none bg-bg-canvas text-fg-default" data-dna="AppShell" data-layout={p.layout}>
          {p.layout === "beside" ? (
            <div className="flex h-full min-w-none">
              {props.sidebar && <div className="app-shell-sidebar flex">{props.sidebar}</div>}
              <div className="flex flex-col flex-1 h-full min-w-none">
                {header}
                {main}
              </div>
            </div>
          ) : (
            <div className="flex flex-col h-full min-w-none">
              {header}
              <div className="flex flex-1 min-h-none min-w-none">
                {props.sidebar && <div className="app-shell-sidebar flex">{props.sidebar}</div>}
                {main}
              </div>
            </div>
          )}
        </div>
      </ShellContext>
      {props.sidebar && (
        <ShellContext value={drawer}>
          <ModalOverlay isOpen={open} onOpenChange={setOpen} isDismissable className="motion-fade backdrop-blur-overlay fixed inset-none z-(--dna-layer-modal) bg-overlay-scrim">
            <Modal className="motion-drawer fixed inset-y-none start-none flex w-sidebar-md max-w-full bg-bg-surface shadow-overlay outline-none">
              <AriaDialog aria-label="Navigation" className="relative flex flex-col flex-1 min-w-none outline-none" data-dna="AppShellDrawer">
                {props.sidebar}
                {/* Escape and the scrim close it too; the button is for touch and screen reader users. */}
                <div className="absolute top-none end-none flex items-center h-bar-md px-sm">
                  <EnclosedContext value>
                    <Button label="Close navigation" hideLabel iconStart="x" variant="tertiary" onPress={() => setOpen(false)} />
                  </EnclosedContext>
                </div>
              </AriaDialog>
            </Modal>
          </ModalOverlay>
        </ShellContext>
      )}
    </>
  )
}
