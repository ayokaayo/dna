import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { AccessibilityInfo, Animated } from "react-native"
import { nativeTheme } from "@dna/tokens/native"
import { Button } from "../src/index.ts"

// Animations run on the native driver, which jest does not execute, so these
// check what each animation is asked to do: its target, duration and driver.
const targets = (spy: jest.SpyInstance) => spy.mock.calls.map(([, config]) => config as Animated.TimingAnimationConfig)

describe("motion", () => {
  afterEach(() => jest.restoreAllMocks())

  it("a pressed Button shrinks to motion.press.scale and returns to 1, on the native driver", async () => {
    const timing = jest.spyOn(Animated, "timing")
    await render(<Button label="Save" />)
    await fireEvent(screen.getByTestId("dna:Button"), "pressIn")
    await fireEvent(screen.getByTestId("dna:Button"), "pressOut")
    const [down, up] = targets(timing)
    expect(down).toMatchObject({ toValue: nativeTheme.motion.pressScale, duration: nativeTheme.duration.fast, useNativeDriver: true })
    expect(up).toMatchObject({ toValue: 1 })
  })

  it("with reduce motion on, a pressed Button does not shrink", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true)
    const timing = jest.spyOn(Animated, "timing")
    await render(<Button label="Save" />)
    await act(async () => {})
    await fireEvent(screen.getByTestId("dna:Button"), "pressIn")
    expect(targets(timing)[0]).toMatchObject({ toValue: 1 })
  })
})
