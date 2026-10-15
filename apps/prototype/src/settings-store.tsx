import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react"
import { createSettingsStore, type SettingsStore } from "./settings.ts"

const Context = createContext<SettingsStore | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createSettingsStore)
  useEffect(() => () => store.cancelPending(), [store])
  return <Context value={store}>{children}</Context>
}

export function useSettings() {
  const store = useContext(Context)
  if (!store) throw new Error("useSettings needs SettingsProvider")
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot)
  return { state, store }
}
