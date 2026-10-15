import { useEffect, useRef, useState } from "react"
import { Text } from "@dna/web"
import type { Workspace } from "./workspace.ts"

export function Preview({ workspace, mode, phone = false, compact = false }: { workspace: Workspace; mode: "light" | "dark"; phone?: boolean; compact?: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const sequence = useRef(0)
  const latest = useRef({ workspace, mode })
  latest.current = { workspace, mode }
  const [ready, setReady] = useState(false)
  const send = () => frame.current?.contentWindow?.postMessage({ type: "dna:render", ...latest.current, sequence: ++sequence.current }, "*")
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== "null") return
      if (event.data?.type === "dna:ready") send()
      if (event.data?.type === "dna:rendered" && event.data.sequence === sequence.current) setReady(true)
    }
    addEventListener("message", receive)
    return () => removeEventListener("message", receive)
  }, [])
  useEffect(() => { setReady(false); send() }, [workspace, mode])
  return <div className="studio-preview-stage" data-phone={phone} data-compact={compact}>
    <iframe ref={frame} title="Live DNA screen preview" src="/canvas.html" sandbox="allow-scripts" onLoad={send} className="studio-preview" />
    {!ready && <Text style="body.sm" color="muted">Preparing preview…</Text>}
  </div>
}
