/**
 * Saved themes. On the published gallery they live in the page's shared
 * database (collection "themes"), so everyone with the link sees the same set
 * and Claude can read them back into src/themes. Anywhere else (a local file,
 * a viewer without access) they fall back to this browser's storage.
 */
import type { ThemeParamsInput } from "@dna/tokens/studio"

export interface SavedTheme {
  name: string
  params: ThemeParamsInput
  savedAt: number
}

export interface ThemeStore {
  /** "shared" when saving reaches everyone with the link, "local" when it stays in this browser. */
  kind: "shared" | "local"
  subscribe(next: (themes: SavedTheme[]) => void): () => void
  save(theme: SavedTheme): Promise<void>
  remove(name: string): Promise<void>
}

type Snapshot = { docs: Array<{ id: string; data(): Record<string, unknown> | undefined }> }
type Db = {
  collection(path: string): {
    doc(id: string): { set(data: Record<string, unknown>): Promise<void>; delete(): Promise<void> }
    onSnapshot(next: (snap: Snapshot) => void, error?: (e: unknown) => void): () => void
  }
}
type ClaudeRuntime = { use(name: string): Promise<unknown> }

const KEY = "dna-gallery-themes-v1"
const byName = (a: SavedTheme, b: SavedTheme) => a.name.localeCompare(b.name)

function asSaved(id: string, data: Record<string, unknown> | undefined): SavedTheme | null {
  if (!data || typeof data.params !== "object" || data.params === null) return null
  return { name: id, params: data.params as ThemeParamsInput, savedAt: Number(data.savedAt) || 0 }
}

function localStore(): ThemeStore {
  const listeners = new Set<(t: SavedTheme[]) => void>()
  const read = (): SavedTheme[] => {
    try {
      const raw = localStorage.getItem(KEY)
      return raw ? (JSON.parse(raw) as SavedTheme[]).sort(byName) : []
    } catch {
      return []
    }
  }
  const write = (themes: SavedTheme[]) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(themes))
    } catch {
      // Storage blocked: the theme lasts until the page closes.
    }
    for (const l of listeners) l([...themes].sort(byName))
  }
  let memory = read()
  return {
    kind: "local",
    subscribe(next) {
      listeners.add(next)
      next(memory)
      return () => listeners.delete(next)
    },
    async save(theme) {
      memory = [...memory.filter((t) => t.name !== theme.name), theme]
      write(memory)
    },
    async remove(name) {
      memory = memory.filter((t) => t.name !== name)
      write(memory)
    },
  }
}

function sharedStore(db: Db): ThemeStore {
  const themes = db.collection("themes")
  return {
    kind: "shared",
    subscribe(next) {
      return themes.onSnapshot(
        (snap) => next(snap.docs.map((d) => asSaved(d.id, d.data())).filter((t): t is SavedTheme => t !== null).sort(byName)),
        () => next([]),
      )
    },
    save: (theme) => themes.doc(theme.name).set({ params: theme.params as Record<string, unknown>, savedAt: theme.savedAt }),
    remove: (name) => themes.doc(name).delete(),
  }
}

/** Starts local and upgrades to the shared store when the viewer can reach it. */
export async function openThemeStore(): Promise<ThemeStore> {
  const runtime = (globalThis as { claude?: ClaudeRuntime }).claude
  if (!runtime?.use) return localStore()
  try {
    const db = (await runtime.use("db")) as Db | null
    return db ? sharedStore(db) : localStore()
  } catch {
    return localStore()
  }
}

export { localStore }
