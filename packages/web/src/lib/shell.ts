import { createContext } from "react"

/**
 * Set by an AppShell that has a sidebar. A TopNav inside reads it to show the Menu button that opens the
 * sidebar as a drawer on narrow screens; `inDrawer` is true inside the drawer, where the sidebar is always open
 * and a pick closes it.
 */
export const ShellContext = createContext<{ openNav: () => void; closeNav: () => void; inDrawer: boolean } | null>(null)

/** Set by a Sidebar, so a SearchBar in it shows as a magnifier while collapsed and opens the sidebar when pressed. */
export const SidebarContext = createContext<{ collapsed: boolean; expand: () => void } | null>(null)
