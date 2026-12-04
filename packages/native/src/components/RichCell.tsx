import type { TableCellValue } from "@dna/contracts"
import { Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { Avatar } from "./Avatar.tsx"
import { Icon } from "./Icon.tsx"
import { Image } from "./Image.tsx"

export type RichCellValue = Extract<TableCellValue, { kind: string }>
export function RichCell({ value, disabled = false }: { value: RichCellValue; disabled?: boolean }) {
  const { tokens, color } = useTheme()
  const label = tokens.text["body.sm"], description = tokens.text["label.sm"]
  return <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs, minWidth: 0, flexShrink: 1 }}>
    {value.kind === "person" ? <Avatar name={value.label} {...(value.src && { src: value.src })} size="sm" decorative /> : value.src ? <View style={{ width: tokens.controlSize.sm, flexShrink: 0 }}><Image src={value.src} aspectRatio="square" decorative /></View> : <Icon name="file" />}
    <View style={{ flexShrink: 1, minWidth: 0 }}>
      <Text style={{ ...label, fontWeight: label.fontWeight as "400", color: disabled ? color.fg.disabled : color.fg.default }}>{value.label}</Text>
      {value.description && <Text style={{ ...description, fontWeight: description.fontWeight as "500", color: disabled ? color.fg.disabled : color.fg.muted }}>{value.description}</Text>}
    </View>
  </View>
}
