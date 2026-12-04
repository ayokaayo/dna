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

/**
 * Spinner motion: one turn per motion.spin.period, forever. With reduced motion
 * it pulses its opacity in place instead, so it still shows that work is going on.
 */
export function useSpin() {
  const { tokens } = useTheme()
  const reduced = useReducedMotion()
  const progress = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const period: number = tokens.motion.spinPeriod
    if (period === 0) return
    progress.setValue(0)
    const loop = Animated.loop(
      reduced
        ? Animated.sequence([
            Animated.timing(progress, { toValue: 1, duration: period, easing: curve(tokens.easing.standard), useNativeDriver: true }),
            Animated.timing(progress, { toValue: 0, duration: period, easing: curve(tokens.easing.standard), useNativeDriver: true }),
          ])
        : Animated.timing(progress, { toValue: 1, duration: period, easing: Easing.linear, useNativeDriver: true }),
    )
    loop.start()
    return () => loop.stop()
  }, [reduced, progress, tokens])
  return reduced
    ? { opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }) }
    : { transform: [{ rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }] }
}

/** Ghost pulse: opacity eases between full and faint over two spin periods, forever. Speed 0 stops it. */
export function useGhostPulse() {
  const { tokens } = useTheme()
  const opacity = useRef(new Animated.Value(1)).current
  useEffect(() => {
    const period: number = tokens.motion.spinPeriod
    if (period === 0) return
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.4, duration: period * 2, easing: curve(tokens.easing.standard), useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: period * 2, easing: curve(tokens.easing.standard), useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [opacity, tokens])
  return { opacity }
}

/**
 * A width that moves between two values over duration.layout on the layout easing, as a sidebar collapses.
 * Width is layout, so it runs on the JS driver; reduced motion jumps.
 */
export function useLayoutWidth(width: number) {
  const { tokens } = useTheme()
  const reduced = useReducedMotion()
  const value = useRef(new Animated.Value(width)).current
  useEffect(() => {
    if (reduced) {
      value.setValue(width)
      return
    }
    Animated.timing(value, { toValue: width, duration: tokens.duration.layout, easing: curve(tokens.easing.layout), useNativeDriver: false }).start()
  }, [width, reduced, value, tokens])
  return value
}

/**
 * An agent at work: three dots brighten in turn, once per spin period. Opacity only, so it stays under reduced
 * motion, where the dots fade together instead of in turn. Speed 0 stops it.
 */
export function useThinkingDots() {
  const { tokens } = useTheme()
  const reduced = useReducedMotion()
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0.3))).current
  useEffect(() => {
    const period: number = tokens.motion.spinPeriod
    if (period === 0) return
    const beat = (v: Animated.Value, delay: number) =>
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: period * 0.35, easing: curve(tokens.easing.standard), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0.3, duration: period * 0.35, easing: curve(tokens.easing.standard), useNativeDriver: true }),
        Animated.delay(period * 0.3 - delay),
      ])
    const loop = Animated.loop(Animated.parallel(dots.map((v, i) => beat(v, reduced ? 0 : (period / 6) * i))))
    loop.start()
    return () => loop.stop()
  }, [reduced, dots, tokens])
  return dots.map((opacity) => ({ opacity }))
}

/** The caret at the end of streaming text blinks; with reduced motion it stays lit. */
export function useBlink() {
  const { tokens } = useTheme()
  const reduced = useReducedMotion()
  const opacity = useRef(new Animated.Value(1)).current
  useEffect(() => {
    const period: number = tokens.motion.spinPeriod
    if (period === 0 || reduced) {
      opacity.setValue(1)
      return
    }
    const half = (period * 1.5) / 2
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0, duration: 0, useNativeDriver: true, delay: half }),
        Animated.timing(opacity, { toValue: 1, duration: 0, useNativeDriver: true, delay: half }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [reduced, opacity, tokens])
  return { opacity }
}
