/** Session-only demo data. The host owns behavior; DNA supplies the controls. */
export type Workspace = { name: string; slug: string; access: "invite" | "workspace" }
type Errors = Partial<Record<keyof Workspace, string>>
type SettingsState = {
  draft: Workspace
  saved: Workspace
  status: "idle" | "pending" | "success" | "error"
  errors: Errors
  failure: "network" | null
  failNext: boolean
  revision: number
  attempts: number
  summary: "pending" | "accepted" | "rejected"
}

function validate(value: Workspace): Errors {
  const errors: Errors = {}
  if (!value.name.trim() || value.name.length > 80) errors.name = "Use a workspace name between 1 and 80 characters."
  if (!/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/.test(value.slug)) errors.slug = "Use 1–48 lowercase letters, numbers or hyphens; start and end with a letter or number."
  return errors
}

export function createSettingsStore() {
  const initial: Workspace = { name: "Meridian", slug: "meridian", access: "invite" }
  let state: SettingsState = { draft: initial, saved: initial, status: "idle", errors: {}, failure: null, failNext: false, revision: 0, attempts: 0, summary: "pending" }
  let generation = 0
  const listeners = new Set<() => void>()
  const update = (patch: Partial<SettingsState>) => {
    state = { ...state, ...patch }
    listeners.forEach((notify) => notify())
  }
  return {
    getSnapshot: () => state,
    subscribe: (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify) } },
    edit<K extends keyof Workspace>(field: K, value: Workspace[K]) {
      if (state.status === "pending") return
      const errors = { ...state.errors }
      delete errors[field]
      update({ draft: { ...state.draft, [field]: value }, errors, status: "idle", failure: null })
    },
    discard() {
      if (state.status === "pending") return
      update({ draft: { ...state.saved }, status: "idle", errors: {}, failure: null, revision: state.revision + 1 })
    },
    failNextSave() { if (state.status !== "pending") update({ failNext: true }) },
    decideSummary(summary: SettingsState["summary"]) { update({ summary }) },
    cancelPending() {
      generation++
      if (state.status === "pending") update({ status: "idle" })
    },
    async save() {
      if (state.status === "pending") return
      const errors = validate(state.draft)
      if (Object.keys(errors).length) { update({ errors, status: "error", failure: null }); return }
      const submitted = { ...state.draft }
      const fail = state.failNext
      const request = ++generation
      update({ status: "pending", errors: {}, failure: null, failNext: false, attempts: state.attempts + 1 })
      // A deterministic demo service, not a network request or persistent workspace.
      await new Promise((resolve) => setTimeout(resolve, 900))
      if (request !== generation) return
      if (fail) { update({ status: "error", failure: "network" }); return }
      if (["taken", "admin", "support"].includes(submitted.slug)) {
        update({ status: "error", errors: { slug: "That workspace URL is already taken. Choose another." } })
        return
      }
      update({ saved: submitted, status: "success" })
    },
  }
}

export type SettingsStore = ReturnType<typeof createSettingsStore>
