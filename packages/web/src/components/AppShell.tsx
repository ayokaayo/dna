import { AppShellContract, type InputPropsOf } from "@dna/contracts"
import { useContext, useEffect, useLayoutEffect, useId, useMemo, useRef, useState, type ReactNode } from "react"
import { Dialog as AriaDialog, Modal, ModalOverlay } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { AssistantContext, ShellContext } from "../lib/shell.ts"
import { Button } from "./Button.tsx"

export type AppShellProps = InputPropsOf<typeof AppShellContract> & {
  /** The top bar: a TopNav. */
  header?: ReactNode
  /** The side navigation: a Sidebar. A drawer on narrow screens. */
  sidebar?: ReactNode
  /** The screen. */
  children?: ReactNode
  /** An AssistantPanel, docked at the end of the screen; a sheet on narrow screens. */
  assistant?: ReactNode
}


/**
 * The shell's assistant, for anything on the screen that opens it: an Ask button, a run picked in an inbox.
 * Null outside an AppShell that has an assistant. Opening it on a narrow screen opens the sheet.
 */
export function useAssistant(): { open: boolean; setOpen: (open: boolean) => void } | null {
  const assistant = useContext(AssistantContext)
  return assistant && { open: assistant.open, setOpen: assistant.setOpen }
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
  const [assistantOpen, setAssistantOpen] = useState(p.assistantOpen)
  // Measured, not queried: the assistant moves between the page and a sheet, so the shell has to know which.
  // Unmeasured (and in jsdom) counts as wide.
  const [narrow, setNarrow] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const page = useMemo(() => (props.sidebar ? { openNav: () => setOpen(true), closeNav: () => {}, inDrawer: false } : null), [props.sidebar])
  const drawer = useMemo(() => ({ openNav: () => {}, closeNav: () => setOpen(false), inDrawer: true }), [])

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !props.assistant || typeof ResizeObserver === "undefined") return
    // Resolve the first layout before paint so a default-open panel never flashes on phones.
    const width = el.getBoundingClientRect().width
    if (width > 0) setNarrow(width < EXPANDED)
    const observer = new ResizeObserver(([entry]) => entry && setNarrow(entry.contentRect.width < EXPANDED))
    observer.observe(el)
    return () => observer.disconnect()
  }, [props.assistant])
  // Starting open only holds where the panel docks; on a narrow screen it waits for the person to ask.
  const [touched, setTouched] = useState(false)
  const titleId = useId()
  const shown = assistantOpen && (touched || !narrow)
  const assistant = useMemo(() => {
    const setOpen = (next: boolean) => {
      setTouched(true)
      setAssistantOpen(next)
    }
    return props.assistant ? { open: shown, setOpen, sheet: narrow, titleId } : null
  }, [props.assistant, shown, narrow, titleId])

  // Widening past the drawer's size class closes it, since the sidebar is back on the page.
  useEffect(() => {
    const el = ref.current
    if (!el || !open || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => entry && entry.contentRect.width >= EXPANDED && setOpen(false))
    observer.observe(el)
    return () => observer.disconnect()
  }, [open])

  const header = props.header && <div className="min-w-none">{props.header}</div>
  const docked = assistant?.open && !narrow && (
    <div className="flex shrink-0 w-panel-md max-w-full rule-start" data-dna="AppShellAssistant">
      {props.assistant}
    </div>
  )
  const main = (
    <>
      <main aria-label={p.contentLabel} className={`flex-1 min-w-none min-h-none overflow-y-auto ${p.inset === "padded" ? "p-lg" : ""}`}>
        {props.children}
      </main>
      {docked}
    </>
  )
  return (
    <AssistantContext value={assistant}>
      <ShellContext value={page}>
        <div ref={ref} className="app-shell h-full min-w-none bg-bg-canvas text-fg-default" data-dna="AppShell" data-layout={p.layout}>
          {p.layout === "beside" ? (
            <div className="flex h-full min-w-none">
              {props.sidebar && <div className="app-shell-sidebar flex">{props.sidebar}</div>}
              <div className="flex flex-col flex-1 h-full min-w-none">
                {header}
                <div className="flex flex-1 min-h-none min-w-none">{main}</div>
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
      {assistant && (
        <ModalOverlay isOpen={assistant.open && narrow} onOpenChange={assistant.setOpen} isDismissable className="motion-fade backdrop-blur-overlay fixed inset-none z-(--dna-layer-modal) bg-overlay-scrim">
          <Modal className="motion-drawer-end fixed inset-y-none end-none flex w-panel-md max-w-full shadow-overlay outline-none">
            <AriaDialog aria-labelledby={assistant.titleId} className="flex flex-col flex-1 min-w-none outline-none" data-dna="AppShellAssistantSheet">
              {props.assistant}
            </AriaDialog>
          </Modal>
        </ModalOverlay>
      )}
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
    </AssistantContext>
  )
}
