/**
 * Keeps a view's bottom edge above the on-screen keyboard. The inset is the part of the view the keyboard
 * covers, measured in window coordinates, so it works whatever sits around the view (a header, a tab bar,
 * a sheet) and whether or not the platform already resized the window: once nothing is covered, it is 0.
 */
import { useEffect, useRef, useState, type RefObject } from "react"
import { Keyboard, LayoutAnimation, Platform, type KeyboardEvent, type View } from "react-native"

export function useKeyboardInset(target: RefObject<View | null>) {
  const [inset, setInset] = useState(0)
  /** The keyboard's top edge in window coordinates, or null while it is hidden. */
  const top = useRef<number | null>(null)

  const measure = (animate?: KeyboardEvent) => {
    const view = target.current
    if (!view) return
    view.measureInWindow((_x, y, _w, height) => {
      // The inset is padding inside the view, so the view's frame, and this overlap, stay put once it applies.
      setInset((current) => {
        const next = top.current === null ? 0 : Math.max(0, Math.round(y + height - top.current))
        if (next === current) return current
        // iOS reports the keyboard's own duration and curve; following them keeps the composer on the keyboard's edge.
        if (animate && animate.duration > 0 && Platform.OS === "ios") {
          LayoutAnimation.configureNext({
            duration: animate.duration,
            update: { duration: animate.duration, type: LayoutAnimation.Types[animate.easing] ?? LayoutAnimation.Types.keyboard },
          })
        }
        return next
      })
    })
  }

  useEffect(() => {
    // iOS announces the keyboard before it moves, so the inset can travel with it; Android only after.
    const show = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow"
    const hide = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide"
    const subs = [
      Keyboard.addListener(show, (e) => {
        top.current = e.endCoordinates.screenY
        measure(e)
      }),
      Keyboard.addListener(hide, (e) => {
        top.current = null
        measure(e)
      }),
    ]
    return () => subs.forEach((s) => s.remove())
  }, [])

  return { inset, measure: () => measure() }
}
