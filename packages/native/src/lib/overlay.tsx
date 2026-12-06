import { BlurView } from "expo-blur"
import { Pressable, StyleSheet } from "react-native"
import { useTheme } from "../theme.tsx"

/**
 * The overlay preset: every modal surface (dialogs, sheets) sits on the page
 * blurred by blur.overlay and lightly dimmed by color.overlay.scrim. Pressing
 * the scrim dismisses when `onDismiss` is given.
 */
export function OverlayBackdrop({ testID, label, onDismiss }: { testID: string; label: string; onDismiss?: () => void }) {
  const { tokens, color, mode } = useTheme()
  return (
    <>
      <BlurView
        testID={testID}
        // expo-blur takes an intensity (0-100) rather than a radius; this maps blur.overlay onto it.
        intensity={Math.min(100, tokens.blur.overlay * 4)}
        tint={mode === "dark" ? "dark" : "light"}
        style={StyleSheet.absoluteFill}
      />
      <Pressable
        accessibilityLabel={label}
        accessible={onDismiss !== undefined}
        onPress={onDismiss}
        style={[StyleSheet.absoluteFill, { backgroundColor: color.overlay.scrim }]}
      />
    </>
  )
}
