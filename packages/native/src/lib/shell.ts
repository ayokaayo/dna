import { createContext } from "react"

/**
 * Set by an AppShell that has a sidebar, as on @dna/web. `narrow` is true below the expanded size class, when
 * a TopNav inside shows the Menu button that opens the drawer; a Sidebar in the drawer closes it on a pick.
 */
export const ShellContext = createContext<{ narrow: boolean; openNav: () => void; closeNav: () => void } | null>(null)
