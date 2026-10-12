/**
 * Motion for native components. The same tokens as the web utilities, applied
 * with Animated on the native driver. Every animation in @dna/native goes
 * through these hooks, and all of them respect the system reduce-motion setting.
 */
import { useEffect, useRef, useState } from "react"
import { AccessibilityInfo, Animated, Easing } from "react-native"
import { useTheme } from "../theme.tsx"

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    let live = true
    AccessibilityInfo.isReduceMotionEnabled().then((v) => live && setReduced(v), () => {})
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced)
    return () => {
      live = false
      sub.remove()
    }
  }, [])
  return reduced
}

const curve = (b: readonly number[]) => Easing.bezier(b[0]!, b[1]!, b[2]!, b[3]!)

/** Press feedback: the control shrinks to motion.press.scale while held. */
export function usePressScale() {
  const { tokens } = useTheme()
  const reduced = useReducedMotion()
  const scale = useRef(new Animated.Value(1)).current
  const to = (value: number) =>
    Animated.timing(scale, {
      toValue: reduced ? 1 : value,
      duration: tokens.duration.fast,
      easing: curve(tokens.easing.standard),
      useNativeDriver: true,
    }).start()
  return {
    style: { transform: [{ scale }] },
    onPressIn: () => to(tokens.motion.pressScale),
    onPressOut: () => to(1),
  }
}

/** Entrance: fades in, rises by motion.enter.offset and grows from motion.enter.scale. */
export function useEnter(visible: boolean) {
  const { tokens } = useTheme()
  const reduced = useReducedMotion()
  const progress = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (!visible) {
      progress.setValue(0)
      return
    }
    Animated.timing(progress, {
      toValue: 1,
      duration: tokens.duration.normal,
      easing: curve(tokens.easing.enter),
      useNativeDriver: true,
    }).start()
  }, [visible, progress, tokens])
  const { enterOffset, enterScale } = tokens.motion
  return {
    opacity: progress,
    transform: reduced
      ? []
      : [
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [enterOffset, 0] }) },
          { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [enterScale, 1] }) },
        ],
  }
}
