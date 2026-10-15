import { AvatarContract, initialsOf, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Image, Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { toneFill, toneText } from "../lib/tone.ts"
import { Motif } from "./Motif.tsx"
import { StatusDot } from "./StatusDot.tsx"

export type AvatarProps = InputPropsOf<typeof AvatarContract>

export function Avatar(props: AvatarProps) {
  const p = parseProps(AvatarContract, props)
  return <AvatarFace key={p.src ?? "initials"} {...p} />
}

function AvatarFace(p: ReturnType<typeof AvatarContract.props.parse>) {
  const { tokens, color } = useTheme()
  const [failed, setFailed] = useState(false)
  const size = tokens.controlSize[p.size]
  const label = tokens.text[p.size === "sm" ? "label.sm" : "label.md"]
  return (
    <View
      testID="dna:Avatar"
      {...(p.decorative
        ? { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const }
        : { role: "img" as const, accessible: true, accessibilityLabel: p.status ? `${p.name}, ${p.status.label}` : p.name })}
      style={{
        width: size,
        height: size,
        // Always round: people stand apart from square controls, and faces crop better in a circle.
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
        ...(p.ring && { padding: tokens.space["3xs"], borderWidth: tokens.borderWidth.default, borderColor: color.border.default }),
      }}
    >
      <View style={{ width: "100%", height: "100%", borderRadius: size / 2, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: toneFill(color, p.tone) }}>
      {p.src && !failed ? (
        <Image testID="dna:AvatarImage" accessible={false} source={{ uri: p.src }} style={{ width: "100%", height: "100%" }} onError={() => setFailed(true)} />
      ) : (
        <Text style={{ ...label, ...(p.initialsStyle === "heading" && { fontFamily: tokens.text["heading.sm"].fontFamily }), fontWeight: label.fontWeight as "500", color: p.tone === "neutral" ? color.fg.muted : toneText(color, p.tone) }}>{initialsOf(p.name)}</Text>
      )}
      </View>
      {(p.decoration !== "none" || p.status) && <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: "absolute", bottom: 0, right: 0, padding: tokens.space["3xs"], borderRadius: tokens.radius.full, backgroundColor: color.bg.surface }}>
        {p.status ? <StatusDot {...p.status} /> : <Motif kind={p.decoration === "none" ? "sparkle" : p.decoration} tone={p.tone} size="sm" />}
      </View>}
    </View>
  )
}
