import { IMAGE_RATIOS, ImageContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Image as NativeImage, Text, View } from "react-native"
import { useTheme } from "../theme.tsx"

export type ImageProps = InputPropsOf<typeof ImageContract>
export function Image(props: ImageProps) {
  const p = parseProps(ImageContract, props)
  return <ImageContent key={p.src} {...p} />
}
function ImageContent(p: ReturnType<typeof ImageContract.props.parse>) {
  const { tokens, color } = useTheme()
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading")
  const label = tokens.text["label.sm"]
  return <View testID="dna:Image" {...(p.decorative ? { "aria-hidden": true, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const } : { role: "img" as const, accessible: true, accessibilityLabel: p.alt })} style={{ width: "100%", minWidth: 0, aspectRatio: IMAGE_RATIOS[p.aspectRatio], borderRadius: tokens.radius.md, overflow: "hidden", backgroundColor: color.bg.neutral, alignItems: "center", justifyContent: "center" }}>
    {state !== "error" && <NativeImage testID="dna:ImageContent" accessible={false} source={{ uri: p.src }} resizeMode={p.fit} style={{ position: "absolute", width: "100%", height: "100%", opacity: state === "loaded" ? 1 : 0 }} onLoad={() => setState("loaded")} onError={() => setState("error")} />}
    {!p.decorative && state !== "loaded" && <Text aria-hidden style={{ ...label, fontWeight: label.fontWeight as "500", color: color.fg.muted, padding: tokens.space.sm, textAlign: "center" }}>{state === "error" ? "Image unavailable" : "Loading image"}</Text>}
  </View>
}
