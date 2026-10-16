import { catalog, safeHref, validateScreen, type ScreenSpec } from "@dna/contracts"
import { compileLive, ThemeParams, type ThemeParamsInput } from "@dna/tokens/studio"

export type Workspace = { version: 1; screen: ScreenSpec; theme: ThemeParamsInput }
export type Proposal = { title: string; explanation: string; baseRevision: number; workspace: Workspace }
export type Session = { applied: Workspace; pending: Proposal | null; history: Workspace[]; revision: number }
export const MAX_JSON_BYTES = 256 * 1024
export const GOOGLE_FONT_NAMES = new Set([
  "Inter", "IBM Plex Mono", "IBM Plex Sans", "JetBrains Mono", "DM Sans", "Space Grotesk", "Space Mono", "Manrope", "Source Serif 4", "Fraunces", "Geist", "Geist Mono",
])
export const FONT_NAMES = new Set([
  ...GOOGLE_FONT_NAMES,
  "system-ui", "ui-sans-serif", "ui-serif", "ui-monospace", "sans-serif", "serif", "monospace", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "Helvetica", "Arial", "Georgia", "Times New Roman", "Menlo", "SFMono-Regular", "Courier New",
])

/** Bound and inspect all JSON before passing it to recursive contract/theme code. */
export function guardJson(value: unknown): void {
  const json = JSON.stringify(value)
  if (!json || new TextEncoder().encode(json).length > MAX_JSON_BYTES) throw new Error("Workspace exceeds the 256 KB limit.")
  const queue: { value: unknown; depth: number }[] = [{ value, depth: 0 }]
  let objects = 0
  while (queue.length) {
    const item = queue.pop()!
    if (item.depth > 32) throw new Error("Workspace exceeds the nesting limit (32).")
    if (typeof item.value !== "object" || item.value === null) continue
    if (++objects > 12000) throw new Error("Workspace has too many values.")
    for (const [key, child] of Object.entries(item.value)) {
      if (["__proto__", "constructor", "prototype"].includes(key) || key.length > 100) throw new Error("Workspace contains an unsupported key.")
      if ((key === "href" || key === "src") && typeof child === "string") {
        if (/[\u0000-\u0020\u007f]/.test(child) || !safeHref(child) || (key === "src" && /^(mailto|tel):/i.test(child))) throw new Error(`Unsafe ${key} in workspace.`)
      }
      queue.push({ value: child, depth: item.depth + 1 })
    }
  }
}

export function checkWorkspace(input: unknown): { ok: true; value: Workspace } | { ok: false; issues: string[] } {
  try {
    guardJson(input)
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Expected a workspace object.")
    const value = input as Partial<Workspace>
    if (value.version !== 1 || !value.screen || !value.theme || Object.keys(value).some(k => !["version", "screen", "theme"].includes(k))) throw new Error("Expected version 1, screen and theme.")
    const nodes: unknown[] = [value.screen.root]
    let count = 0
    while (nodes.length) {
      const node = nodes.pop()
      if (++count > 2000) throw new Error("A screen can contain at most 2000 nodes.")
      if (!node || typeof node !== "object") continue
      const n = node as { type?: unknown; slots?: Record<string, unknown> }
      if (typeof n.type !== "string" || !Object.hasOwn(catalog, n.type)) throw new Error("Screen contains an unknown component.")
      if (n.slots && typeof n.slots === "object") for (const slot of Object.values(n.slots)) if (Array.isArray(slot)) nodes.push(...slot)
    }
    const issues = validateScreen(value.screen)
    if (issues.length) return { ok: false, issues: issues.slice(0, 20).map(i => `${i.code} ${i.path}: ${i.message}`) }
    const parsed = ThemeParams.safeParse(value.theme)
    if (!parsed.success) return { ok: false, issues: parsed.error.issues.slice(0, 20).map(i => `theme.${i.path.join(".")}: ${i.message}`) }
    if (parsed.data.name.length > 32) throw new Error("Theme names must be at most 32 characters.")
    if (Object.keys(parsed.data.overrides).length) throw new Error("Use theme parameters; raw token overrides are not allowed in this workspace.")
    for (const stack of [parsed.data.type.text, parsed.data.type.heading, parsed.data.type.code]) {
      if (stack.length > 12 || stack.some(font => !FONT_NAMES.has(font))) throw new Error("Choose a supported font family from the DNA workspace catalog.")
    }
    if (Object.values(parsed.data.type.weights).some(weight => !Number.isFinite(weight) || weight < 100 || weight > 900)) throw new Error("Font weights must be between 100 and 900.")
    compileLive(parsed.data, "canvas")
    return { ok: true, value: structuredClone({ version: 1, screen: value.screen, theme: parsed.data }) }
  } catch (error) {
    return { ok: false, issues: [error instanceof Error ? error.message : "Invalid workspace."] }
  }
}

export function requireWorkspace(input: unknown): Workspace {
  const checked = checkWorkspace(input)
  if (!checked.ok) throw new Error(checked.issues.join("\n"))
  return checked.value
}
export const newSession = (workspace: Workspace): Session => ({ applied: requireWorkspace(workspace), pending: null, history: [], revision: 0 })
export const visibleWorkspace = (session: Session) => session.pending?.workspace ?? session.applied
export function propose(session: Session, candidate: Proposal): Session {
  if (candidate.baseRevision !== session.revision) throw new Error("The workspace changed while this reply was being prepared. Ask again using the current canvas.")
  return { ...session, pending: { ...candidate, workspace: requireWorkspace(candidate.workspace) }, revision: session.revision + 1 }
}
export function apply(session: Session): Session {
  if (!session.pending) return session
  return { applied: requireWorkspace(session.pending.workspace), history: [...session.history, session.applied].slice(-20), pending: null, revision: session.revision + 1 }
}
export const discard = (session: Session): Session => ({ ...session, pending: null, revision: session.revision + 1 })
export function undo(session: Session): Session {
  // Undo removes a preview first; a second Undo returns to the previous applied snapshot.
  if (session.pending) return discard(session)
  const previous = session.history.at(-1)
  return { ...session, applied: previous ?? session.applied, history: previous ? session.history.slice(0, -1) : session.history, pending: null, revision: session.revision + 1 }
}
export function importWorkspace(text: string, current: Workspace): Workspace {
  if (new TextEncoder().encode(text).length > MAX_JSON_BYTES) throw new Error("Import exceeds the 256 KB limit.")
  const input: unknown = JSON.parse(text)
  guardJson(input)
  if (!input || typeof input !== "object") throw new Error("Expected workspace, screen or theme JSON.")
  if ("root" in input) return requireWorkspace({ ...current, screen: input })
  if ("color" in input && "type" in input) return requireWorkspace({ ...current, theme: input })
  return requireWorkspace(input)
}
