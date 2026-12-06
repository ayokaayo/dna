import { createContext } from "react"

/** Set by DialogTrigger on its button: pressing it opens the dialog. */
export const DialogOpenContext = createContext<(() => void) | null>(null)
/** Set by DialogTrigger on its dialog: whether it is open, and how to close it. */
export const DialogStateContext = createContext<{ isOpen: boolean; close: () => void } | null>(null)
/** Set inside a Dialog's actions: pressing any action button closes the dialog after its own handler runs. */
export const DialogActionContext = createContext<(() => void) | null>(null)
