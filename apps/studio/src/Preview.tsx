import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import { ThinkingIndicator } from "@dna/web"
import type { Workspace } from "./workspace.ts"

export function Preview({ workspace, mode, phone = false, compact = false, fit = false, fill = false, viewport: frameViewport = "content", title = "Live DNA screen preview" }: { workspace: Workspace; mode: "light" | "dark"; phone?: boolean; compact?: boolean; fit?: boolean; fill?: boolean; viewport?: "content" | "device"; title?: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const sequence = useRef(0)
  const connected = useRef(false)
  const latest = useRef({ workspace, mode })
  latest.current = { workspace, mode }
  const [rendering, setRendering] = useState(true)
  const [ready, setReady] = useState(false)
  const [height, setHeight] = useState<number | undefined>()
  const [scale, setScale] = useState(1)
  const send = () => frame.current?.contentWindow?.postMessage({ type: "dna:render", ...latest.current, sequence: ++sequence.current }, "*")
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== "null" || event.data?.sequence !== sequence.current) return
      if (event.data?.type === "dna:rendered") { setReady(true); setRendering(false) }
      if (event.data?.type === "dna:measure" && Number.isFinite(event.data.height) && event.data.height > 0 && event.data.height <= 20000) setHeight(Math.ceil(event.data.height) + ((frame.current?.offsetHeight ?? 0) - (frame.current?.clientHeight ?? 0)))
    }
    const handshake = (event: MessageEvent) => { if (event.source === frame.current?.contentWindow && event.origin === "null" && event.data?.type === "dna:ready") { connected.current = true; send() } }
    addEventListener("message", receive); addEventListener("message", handshake)
    return () => { removeEventListener("message", receive); removeEventListener("message", handshake) }
  }, [])
  useEffect(() => { setRendering(true); if (connected.current) send() }, [workspace, mode])
  useLayoutEffect(() => {
    const resize = () => {
      if (!frame.current || !viewport.current) return
      const w = viewport.current.clientWidth, h = viewport.current.clientHeight
      setScale(fit ? Math.min(1, w / frame.current.offsetWidth, h / frame.current.offsetHeight) : 1)
    }
    const observer = new ResizeObserver(resize)
    if (viewport.current) observer.observe(viewport.current)
    if (frame.current) observer.observe(frame.current)
    resize()
    return () => observer.disconnect()
  }, [fit, phone, height])
  // Measured geometry, not design values: fit the complete rendered screen into the available canvas.
  const geometry = { "--studio-preview-scale": scale, ...(fit && frameViewport === "content" && height ? { height } : {}) } as CSSProperties
  return <div className="studio-preview-stage" data-rendering={rendering} data-ready={ready} data-phone={phone} data-compact={compact} data-fit={fit} data-fill={fill} data-viewport={frameViewport}>
    <div className="studio-preview-viewport" ref={viewport}>
      <iframe ref={frame} aria-hidden={!ready} inert={!ready} title={title} src="/canvas.html" sandbox="allow-scripts" className="studio-preview" style={geometry} />
    </div>
    {!ready && <div className="studio-preview-loading"><ThinkingIndicator label="Preparing preview…" /></div>}
  </div>
}
