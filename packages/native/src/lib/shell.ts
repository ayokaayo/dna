import { createContext } from "react"

/**
 * Set by an AppShell that has a sidebar, as on @dna/web. `narrow` is true below the expanded size class, when
 * a TopNav inside shows the Menu button that opens the drawer; `inDrawer` is true inside the drawer, where the
 * sidebar is always open and a pick closes it.
 */
export const ShellContext = createContext<{ narrow: boolean; openNav: () => void; closeNav: () => void; inDrawer: boolean } | null>(null)

/** Set by a Sidebar, so a SearchBar in it shows as a magnifier while collapsed and opens the sidebar when pressed. */
export const SidebarContext = createContext<{ collapsed: boolean; expand: () => void } | null>(null)
