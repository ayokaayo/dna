import { COVER_ART, DocumentCoverContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Text, View } from "react-native"
import { Visual } from "../lib/visual.tsx"
import { toneFill, toneText } from "../lib/tone.ts"
import { useTheme } from "../theme.tsx"

export type DocumentCoverProps = InputPropsOf<typeof DocumentCoverContract>
export function DocumentCover(props: DocumentCoverProps) {
  const p = parseProps(DocumentCoverContract, props)
  const { tokens, color } = useTheme()
  const t = (style: "label.sm" | "heading.lg" | "body.sm") => ({ ...tokens.text[style], fontWeight: tokens.text[style].fontWeight as "400", flexShrink: 1 })
  return <View testID="dna:DocumentCover" style={{ gap: tokens.space.xs, width: "100%", maxWidth: tokens.controlSize.lg * 7, minWidth: 0 }}>
    <View style={{ gap: tokens.space.md, padding: tokens.space.lg, borderRadius: tokens.radius.md, borderWidth: tokens.borderWidth.default, borderColor: color.border.default, backgroundColor: toneFill(color, p.tone) }}>
      <Text style={{ ...t("label.sm"), color: toneText(color, p.tone) }}>{p.brand}</Text>
      <Text style={{ ...t("heading.lg"), color: color.fg.default }}>{p.title}</Text>
      {p.subtitle && <Text style={{ ...t("body.sm"), color: color.fg.muted }}>{p.subtitle}</Text>}
      {p.variant !== "typography" && <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ aspectRatio: 320 / 130 }}><Visual scene={COVER_ART[p.variant]} tone={p.tone} /></View>}
      {p.footer && <Text style={{ ...t("label.sm"), color: color.fg.muted }}>{p.footer}</Text>}
    </View>
    <Text style={{ ...t("label.sm"), color: color.fg.muted }}>Cover illustration</Text>
  </View>
}
