import { createContext } from "react"

/**
 * Set by a CommandPalette around its trigger. A SearchBar inside opens the palette instead of searching in place,
 * and leaves ⌘K to the palette.
 */
export const CommandPaletteContext = createContext<{ open: () => void; label: string; shortcut: boolean } | null>(null)
