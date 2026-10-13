import { createContext } from "react"

/**
 * Set by an AppShell that has a sidebar. A TopNav inside reads it to show the Menu button that opens the
 * sidebar as a drawer on narrow screens; a Sidebar inside the drawer calls `closeNav` when an item is picked.
 */
export const ShellContext = createContext<{ openNav: () => void; closeNav: () => void } | null>(null)
