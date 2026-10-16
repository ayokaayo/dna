/**
 * The pilot's one store: the reducer's state, the scripted agent's timers, and the moves screens make. Screens
 * read it with useStore; nothing else holds state that two screens share.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react"
import { showToast } from "@dna/web"
import { afterReview, clock, decline, HUNKS, publish, respond, runPlan, type Beat } from "./agent.ts"
import { workspaceReply } from "./workspace-assistant.ts"
import { initialState, reduce, type Decision, type State } from "./state.ts"

export type Store = {
  state: State
  /** True while the agent is working: the composer shows Stop. */
  busy: boolean
  send: (text: string) => void
  sendWorkspace: (text: string) => void
  newWorkspaceChat: () => void
  proposeSummary: () => void
  draft: () => void
  run: () => void
  decide: (hunk: string, decision: Decision) => void
  approve: () => void
  deny: () => void
  stop: () => void
  newChat: () => void
}

const StoreContext = createContext<Store | null>(null)

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error("useStore needs a StoreProvider")
  return store
}

let said = 0

export function StoreProvider({ children, onPublished }: { children: ReactNode; onPublished: () => void }) {
  const [state, dispatch] = useReducer(reduce, undefined, initialState)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const [busy, setBusy] = useState(false)
  // Beats read the latest state when they're scheduled, not when the callback was made.
  const latest = useRef(state)
  latest.current = state
  const pending = useRef<Record<string, Decision>>({})
  const published = useRef(onPublished)
  published.current = onPublished

  const cancel = useCallback(() => {
    for (const t of timers.current) clearTimeout(t)
    timers.current.clear()
    setBusy(false)
  }, [])
  useEffect(() => cancel, [cancel])

  const play = useCallback((beats: Beat[]) => {
    let at = 0
    setBusy(true)
    beats.forEach((beat, i) => {
      at += beat.after
      const t = setTimeout(() => {
        timers.current.delete(t)
        if (beat.action) dispatch(beat.action)
        if (beat.effect === "published") published.current()
        if (i === beats.length - 1) setBusy(timers.current.size > 0)
      }, at)
      timers.current.add(t)
    })
  }, [])

  const store = useMemo<Store>(() => {
    const send = (text: string) => {
      dispatch({ type: "say", id: `said-${++said}`, text, time: clock() })
      play(respond(text, latest.current))
    }
    const proposeSummary = () => {
      if (latest.current.turns.some((t) => t.role === "assistant" && t.ask?.kind === "workspace-summary")) return
      const id = `summary-${++said}`
      dispatch({ type: "say", id: `request-${id}`, text: "Add a workspace summary", time: clock(), scope: "settings" })
      dispatch({ type: "agentStart", id, time: clock(), scope: "settings" })
      dispatch({ type: "append", id, text: "This change adds a summary above Settings. Accept shows it; Reject or Undo removes it. The decision below reflects whether you've already accepted it. Your unsaved form edits stay in place." })
      dispatch({ type: "ask", id, ask: { kind: "workspace-summary" } })
      dispatch({ type: "finish", id })
    }
    return {
      state,
      busy,
      send,
      proposeSummary,
      newWorkspaceChat: () => dispatch({ type: "workspaceChatReset" }),
      sendWorkspace: (text) => {
        const reply = workspaceReply(text)
        if (reply.kind === "summary") { proposeSummary(); return }
        const id = `workspace-${++said}`
        dispatch({ type: "say", id: `request-${id}`, text, time: clock(), scope: "settings" })
        dispatch({ type: "agentStart", id, time: clock(), scope: "settings" })
        dispatch({ type: "append", id, text: reply.text })
        dispatch({ type: "finish", id })
      },
      draft: () => send("Draft the 2.5 release"),
      run: () => {
        if (latest.current.phase !== "plan") return
        pending.current = {}
        play(runPlan())
      },
      decide: (hunk, decision) => {
        dispatch({ type: "decide", hunk, decision })
        // Accept all fires once per change in the same tick, before React re-renders, so the decisions so far
        // are kept here rather than read from the last render.
        const decisions = (pending.current = { ...latest.current.decisions, ...pending.current, [hunk]: decision })
        // The agent carries on once every change is decided, and the review card locks.
        if (latest.current.phase === "review" && HUNKS.every((h) => (decisions[h.id] ?? "pending") !== "pending")) {
          pending.current = {}
          dispatch({ type: "phase", phase: "approval" })
          play(afterReview(decisions))
        }
      },
      approve: () => latest.current.phase === "approval" && play(publish()),
      deny: () => latest.current.phase === "approval" && play(decline()),
      stop: () => {
        if (latest.current.phase === "publishing") {
          showToast({ title: "A deploy can't stop halfway", description: "It finishes in a moment; roll back from Releases if you need to." })
          return
        }
        cancel()
        dispatch({ type: "stop" })
      },
      newChat: () => {
        cancel()
        pending.current = {}
        dispatch({ type: "reset" })
      },
    }
  }, [state, busy, play, cancel])

  return <StoreContext value={store}>{children}</StoreContext>
}
