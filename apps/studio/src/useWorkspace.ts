import { useEffect, useRef, useState } from "react"
import { compileLive } from "@dna/tokens/studio"
import { apply, discard, importWorkspace, newSession, propose, requireWorkspace, undo, visibleWorkspace, type Session, type Workspace } from "./workspace.ts"
import { initialWorkspace } from "./fixtures.ts"
import { resolveReply, type AssistantRequest } from "./assistant-protocol.ts"
import { exportWorkspace } from "./files.ts"

function routeFromHash() {
  const route = location.hash.replace(/^#\/?/, "")
  if (route.startsWith("c-")) return `library/${route.slice(2).split("-")[0]}`
  if (["catalog", "elements", "reactions", "mutations"].includes(route)) return `library/${route}`
  if (route === "foundations") return "library/elements"
  if (route === "themes") return "library/mutations"
  if (route.startsWith("o-")) return "canvas"
  return route || "home"
}
const STORAGE = "dna-workspace-v1"
export type Turn = { id: number; role: "user" | "assistant" | "system"; text: string; retry?: string }
export type Connection = { available: boolean; provider: string; message: string; requiresAccessCode?: boolean }
function restore(): { session: Session; notice: string } {
  try {
    const saved = localStorage.getItem(STORAGE)
    return { session: newSession(saved ? requireWorkspace(JSON.parse(saved)) : initialWorkspace), notice: "" }
  } catch { return { session: newSession(initialWorkspace), notice: "Your saved workspace could not be restored. You can keep working; export to keep a copy." } }
}
export function useWorkspace() {
  const [boot] = useState(restore)
  const [session, setSession] = useState(boot.session)
  const current = useRef(session)
  const canvasVisited = useRef(false)
  const [draftIssue, setDraftIssue] = useState("")
  const [notice, setNotice] = useState(boot.notice)
  const [turns, setTurns] = useState<Turn[]>([])
  const counter = useRef(0)
  const [busy, setBusy] = useState(false)
  const request = useRef<AbortController | null>(null)
  const generation = useRef(0)
  const [connection, setConnection] = useState<Connection>({ available: false, provider: "checking", message: "Checking the assistant connection…" })
  const [accessCode, setAccessCode] = useState("")
  const [component, setComponent] = useState<string | undefined>()
  const [viewMode, setViewMode] = useState<"light" | "dark">("light")
  const [phone, setPhone] = useState(false)
  const [route, setRoute] = useState(routeFromHash)
  useEffect(() => { if (!route.startsWith("library/")) setComponent(undefined) }, [route])
  useEffect(() => {
    const follow = () => setRoute(routeFromHash())
    addEventListener("hashchange", follow)
    void fetch("/api/assistant").then(r => { if (!r.ok) throw new Error(); return r.json() }).then((value: Connection) => setConnection(value)).catch(() => setConnection({ available: false, provider: "offline", message: "The assistant is offline. Library, canvas and checks still work." }))
    return () => { removeEventListener("hashchange", follow); request.current?.abort() }
  }, [])
  const go = (next: string) => { location.hash = `#/${next}`; setRoute(next) }
  const add = (role: Turn["role"], text: string, retry?: string) => setTurns(previous => [...previous, { id: ++counter.current, role, text, ...(retry ? { retry } : {}) }].slice(-20))
  const update = (next: Session, persist = false) => {
    current.current = next; setSession(next)
    if (persist) {
      try { localStorage.setItem(STORAGE, JSON.stringify(next.applied)); setNotice("") }
      catch { setNotice("Browser storage is unavailable. Your work is kept in this tab; export a copy before leaving.") }
    }
  }
  const draft = (workspace: Workspace, title: string, explanation: string) => {
    const checked = requireWorkspace(workspace)
    if (JSON.stringify(checked) === JSON.stringify(current.current.applied)) {
      if (current.current.pending) update(discard(current.current))
      return
    }
    update(propose(current.current, { workspace: checked, title, explanation, baseRevision: current.current.revision }))
  }
  const stage = (workspace: Workspace, title: string, explanation: string, revision = current.current.revision) => {
    update(propose(current.current, { workspace, title, explanation, baseRevision: revision }))
    go("canvas")
  }
  const applyChange = () => { if (draftIssue) { setNotice("Finish or discard the incomplete parameter adjustment before applying."); return } if (!current.current.pending) return; update(apply(current.current), true); add("system", "Applied to your workspace. Undo is available.") }
  const discardChange = () => { update(discard(current.current)); add("system", "Preview discarded. Your applied workspace is unchanged.") }
  const undoChange = () => { update(undo(current.current), true); add("system", "Undid the latest change.") }
  const reset = () => { request.current?.abort(); ++generation.current; update({ ...newSession(initialWorkspace), revision: current.current.revision + 1 }, true); setTurns([]); setBusy(false); request.current = null; setNotice("Workspace reset to the original example.") }
  const cancel = () => { ++generation.current; request.current?.abort(); request.current = null; setBusy(false); update({ ...current.current, revision: current.current.revision + 1 }); add("system", "Request stopped. Your workspace is unchanged.") }
  const audit = () => {
    const workspace = requireWorkspace(visibleWorkspace(current.current))
    const checks = compileLive(workspace.theme, "canvas").generated.contrast
    const text = `Checks run locally: the screen meets DNA's component contracts. ${checks.length} text-role contrast checks passed across light and dark modes. These checks do not certify layout, interaction accessibility or a physical device.`
    add("assistant", text); go("checks")
  }
  const send = async (text: string) => {
    if (!text.trim() || request.current) return
    if (text.trim().length > 4000) { add("system", "Please keep each message under 4,000 characters. Your workspace is unchanged."); return }
    const command = text.trim().toLowerCase().replace(/[.!]$/, "")
    add("user", text)
    if (/^(apply|apply it|apply changes|commit|commit changes)$/.test(command)) { if (current.current.pending) applyChange(); else add("system", "There is no pending change to apply."); return }
    if (/^(undo|undo it|undo change)$/.test(command)) { undoChange(); return }
    if (/^(discard|discard it|discard changes)$/.test(command)) { discardChange(); return }
    if (/^(audit|run checks|check this screen)$/.test(command)) { audit(); return }
    if (/^(export|export workspace)$/.test(command)) { exportWorkspace(current.current.applied); add("system", "Exported your applied workspace as JSON."); return }
    if (!connection.available) { add("assistant", connection.message, text); return }
    if (connection.requiresAccessCode && !accessCode) { add("assistant", "Enter your workspace access code in Connection to use the assistant.", text); return }
    const controller = new AbortController()
    request.current = controller; setBusy(true)
    const id = ++generation.current, revision = current.current.revision
    const snapshot = visibleWorkspace(current.current)
    const payload: AssistantRequest = { message: text, history: turns.filter((t): t is Turn & { role: "user" | "assistant" } => t.role !== "system").slice(-12).map(t => ({ role: t.role, content: t.text.slice(0, 6000) })), workspace: snapshot, revision, ...(component ? { component } : {}) }
    try {
      const response = await fetch("/api/assistant", { method: "POST", signal: controller.signal, headers: { "content-type": "application/json", "x-dna-studio": "workspace-v1", ...(accessCode ? { authorization: `Bearer ${accessCode}` } : {}) }, body: JSON.stringify(payload) })
      const data: unknown = await response.json()
      if (id !== generation.current) return
      if (revision !== current.current.revision) { add("system", "The workspace changed while the assistant was working. Its reply was discarded; ask again for the current canvas."); return }
      if (!response.ok) throw new Error((data as { error?: string }).error ?? "The assistant could not complete this request.")
      const resolved = resolveReply(data, snapshot)
      if (resolved.reply.action === "audit") audit()
      else {
        add("assistant", resolved.reply.message)
        if (resolved.workspace) stage(resolved.workspace, resolved.reply.title || "Proposed change", resolved.reply.message, revision)
      }
    } catch (error) {
      if (id === generation.current && !controller.signal.aborted) add("assistant", `Could not complete the request. ${error instanceof Error ? error.message : "Try again."}`.slice(0, 6000), text)
    } finally { if (id === generation.current) { setBusy(false); request.current = null } }
  }
  const newChat = () => { ++generation.current; request.current?.abort(); request.current = null; setBusy(false); setTurns([]) }
  const importFile = async (file: File) => {
    try {
      if (file.size > 256 * 1024) throw new Error("Import exceeds 256 KB.")
      const revision = current.current.revision, snapshot = visibleWorkspace(current.current)
      stage(importWorkspace(await file.text(), snapshot), "Imported workspace", "Review the imported content before applying it.", revision)
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not import this file.") }
  }
  return { canvasVisited, draftIssue, setDraftIssue, session, workspace: visibleWorkspace(session), notice, setNotice, turns, busy, connection, accessCode, setAccessCode, component, setComponent, viewMode, setViewMode, phone, setPhone, route, go, stage, draft, applyChange, discardChange, undoChange, reset, cancel, audit, send, newChat, importFile }
}
export type Studio = ReturnType<typeof useWorkspace>
