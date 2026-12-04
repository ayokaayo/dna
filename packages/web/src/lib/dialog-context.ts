import { createContext } from "react"

/** Set inside a Dialog's actions, so pressing any action button closes the dialog after its own handler runs. */
export const DialogActionContext = createContext<(() => void) | null>(null)
