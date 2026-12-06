/** expo-blur needs Expo's runtime; in the browser preview a View with a CSS backdrop blur stands in. */
import { View, type ViewProps } from "react-native"

export function BlurView({ intensity = 50, style, ...rest }: ViewProps & { intensity?: number; tint?: string }) {
  return <View {...rest} style={[style, { backdropFilter: `blur(${Math.round(intensity / 5)}px)` } as object]} />
}
