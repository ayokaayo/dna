import { createContext } from "react"
import type { GestureResponderEvent } from "react-native"

/**
 * Set by an AppShell that has a sidebar, as on @dna/web. `narrow` is true below the expanded size class, when
 * a TopNav inside shows the Menu button that opens the drawer; `inDrawer` is true inside the drawer, where the
 * sidebar is always open and a pick closes it.
 */
export const ShellContext = createContext<{ narrow: boolean; openNav: () => void; closeNav: () => void; inDrawer: boolean } | null>(null)

/**
 * Set by a Sidebar, so a SearchBar in it shows as a magnifier while collapsed and opens the sidebar when pressed.
 * `tip` shows a label beside the rail, for a long press on a collapsed row.
 */
export const SidebarContext = createContext<{ collapsed: boolean; expand: () => void; tip?: (label: string, e: GestureResponderEvent) => void } | null>(null)

/**
 * Set by an AppShell that has an assistant, as on @dna/web. A TopNav inside reads it to show the Assistant
 * toggle; the AssistantPanel reads it for its Close button. `sheet` is true while the panel opens over the screen;
 * the panel puts `titleId` on its title so the sheet is named by it.
 */
export const AssistantContext = createContext<{ open: boolean; setOpen: (open: boolean) => void; sheet: boolean; titleId: string } | null>(null)
