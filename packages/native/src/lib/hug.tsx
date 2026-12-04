import type { ReactNode } from "react"
import { View } from "react-native"

/**
 * Sizes a component to its content without pinning alignSelf. A component that sets alignSelf: "flex-start"
 * hugs its content in a column, but then ignores a row's alignItems and rides to the top of a centred header
 * or footer. Inside this row wrapper it hugs the same way, and the wrapper follows whatever row or column holds it.
 */
export function Hug({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: "row", maxWidth: "100%" }}>{children}</View>
}
