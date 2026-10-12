import { AvatarContract, initialsOf, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Image, Text, View } from "react-native"
import { useTheme } from "../theme.tsx"

export type AvatarProps = InputPropsOf<typeof AvatarContract>

export function Avatar(props: AvatarProps) {
  const p = parseProps(AvatarContract, props)
  const { tokens, color } = useTheme()
  const [failed, setFailed] = useState(false)
  const size = tokens.controlSize[p.size]
  const label = tokens.text[p.size === "sm" ? "label.sm" : "label.md"]
  return (
    <View
      testID="dna:Avatar"
      {...(p.decorative
        ? { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const }
        : { role: "img" as const, accessible: true, accessibilityLabel: p.name })}
      style={{
        width: size,
        height: size,
        // Always round: people stand apart from square controls, and faces crop better in a circle.
        borderRadius: size / 2,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: color.bg.neutral,
      }}
    >
      {p.src && !failed ? (
        <Image source={{ uri: p.src }} style={{ width: size, height: size }} onError={() => setFailed(true)} />
      ) : (
        <Text style={{ ...label, fontWeight: label.fontWeight as "500", color: color.fg.muted }}>{initialsOf(p.name)}</Text>
      )}
    </View>
  )
}
