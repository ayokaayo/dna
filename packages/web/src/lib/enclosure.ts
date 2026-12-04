import { createContext } from "react"

/**
 * True inside a component whose contract says it encloses its content (it
 * draws a box). Placement rules read it, so a boxless icon button is allowed
 * in a card or dialog and rejected when it stands alone.
 */
export const EnclosedContext = createContext(false)
