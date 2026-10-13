import { createContext } from "react"

/** Set by Tooltip on its button: the hint becomes the button's accessibility hint, and a long press shows it. */
export const TooltipContext = createContext<{ hint: string; show: () => void } | null>(null)
