import { Component, useEffect, useState, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { Banner, IconStyle, ThinkingDots, ThinkingMarkProvider, renderSpec } from "@dna/web"
import { compileLive } from "@dna/tokens/studio"
import { checkWorkspace, GOOGLE_FONT_NAMES, type Workspace } from "./workspace.ts"

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  override render() { return this.state.failed ? <Banner tone="danger" title="This preview could not render" description="Try another example or discard the proposed change." /> : this.props.children }
}
function CanvasRoot() {
  const [view, setView] = useState<{ workspace: Workspace; mode: "light" | "dark"; sequence: number } | null>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== parent || event.origin !== location.origin || event.data?.type !== "dna:render") return
      const result = checkWorkspace(event.data.workspace)
      if (!result.ok) { setError(result.issues.join(" ")); return }
      if (!["light", "dark"].includes(event.data.mode) || !Number.isSafeInteger(event.data.sequence)) return
      setError("")
      setView({ workspace: result.value, mode: event.data.mode, sequence: event.data.sequence })
    }
    addEventListener("message", receive)
    // Preview links are visual content, never navigation or a way out of the frame.
    const noNavigation = (event: MouseEvent) => { if ((event.target as Element | null)?.closest("a")) event.preventDefault() }
    document.addEventListener("click", noNavigation, true)
    parent.postMessage({ type: "dna:ready" }, location.origin)
    return () => { removeEventListener("message", receive); document.removeEventListener("click", noNavigation, true) }
  }, [])
  useEffect(() => {
    if (!view) return
    let cancelled = false
    document.documentElement.dataset.theme = view.mode
    const families = [...new Set([view.workspace.theme.type.text[0], view.workspace.theme.type.heading[0], view.workspace.theme.type.code[0]])].filter((name): name is string => typeof name === "string" && GOOGLE_FONT_NAMES.has(name))
    let link = document.querySelector<HTMLLinkElement>("link[data-fonts]")
    const href = families.length ? `https://fonts.googleapis.com/css2?${families.map(f => `family=${encodeURIComponent(f)}:wght@400;500;600;700`).join("&")}&display=swap` : ""
    let removeFontListeners = () => {}
    const stylesheet = new Promise<void>(resolve => {
      if (!href) { link?.remove(); resolve(); return }
      if (!link) { link = document.createElement("link"); link.rel = "stylesheet"; link.dataset.fonts = ""; document.head.append(link) }
      if (link.href === href && (link.sheet || link.dataset.settled === "true")) { resolve(); return }
      const finish = () => { element.dataset.settled = "true"; removeFontListeners(); resolve() }
      const timeout = setTimeout(() => { if (!cancelled) element.remove(); finish() }, 2000)
      const element = link
      removeFontListeners = () => { clearTimeout(timeout); element.removeEventListener("load", finish); element.removeEventListener("error", finish) }
      link.addEventListener("load", finish); link.addEventListener("error", finish)
      if (link.href !== href) { delete link.dataset.settled; link.href = href }
    })
    const screen = document.querySelector<HTMLElement>(".canvas-screen")
    if (!screen) { removeFontListeners(); return }
    const measure = () => {
      const css = getComputedStyle(screen)
      const top = screen.getBoundingClientRect().top
      const contentHeight = Math.max(0, ...Array.from(screen.children, child => child.getBoundingClientRect().bottom - top)) + parseFloat(css.paddingBottom)
      const height = screen.dataset.framed === "true" ? parseFloat(css.getPropertyValue("--dna-size-content-md")) : contentHeight
      parent.postMessage({ type: "dna:measure", sequence: view.sequence, height }, location.origin)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(screen)
    for (const child of screen.children) observer.observe(child)
    // Keep the first frame behind the DNA loader until typography and geometry agree.
    // Subsequent edits keep the previous preview visible while the next render settles.
    let firstFrame = 0, secondFrame = 0
    let fontTimeout: ReturnType<typeof setTimeout> | undefined
    void stylesheet.then(() => {
      if (cancelled) return
      return new Promise<void>(resolve => {
        // A failed font host must not leave the whole canvas behind a loader.
        fontTimeout = setTimeout(() => { if (!cancelled) link?.remove(); resolve() }, 2000)
        void document.fonts.ready.then(() => { clearTimeout(fontTimeout); resolve() })
      })
    }).then(() => {
      if (cancelled) return
      firstFrame = requestAnimationFrame(() => { secondFrame = requestAnimationFrame(() => {
        if (cancelled) return
        measure()
        parent.postMessage({ type: "dna:rendered", sequence: view.sequence }, location.origin)
      }) })
    })
    measure()
    return () => { cancelled = true; clearTimeout(fontTimeout); removeFontListeners(); cancelAnimationFrame(firstFrame); cancelAnimationFrame(secondFrame); observer.disconnect() }
  }, [view])
  if (error) return <Banner tone="danger" title="Preview validation failed" description={error.slice(0, 240)} />
  if (!view) return null
  const live = compileLive(view.workspace.theme, "canvas")
  const framed = ["AppShell", "Conversation", "AssistantPanel"].includes(view.workspace.screen.root.type)
  return <ThinkingMarkProvider mark={ThinkingDots}><IconStyle weight={view.workspace.theme.icons?.weight ?? "regular"}>
    <style>{live.css}</style>
    <div className="canvas-screen" data-framed={framed}>
      <Boundary key={view.sequence}>{renderSpec(view.workspace.screen.root)}</Boundary>
    </div>
  </IconStyle></ThinkingMarkProvider>
}
createRoot(document.getElementById("root")!).render(<CanvasRoot />)
