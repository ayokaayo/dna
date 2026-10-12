import { FIELD_MESSAGE_ICONS, type FieldMessageTone } from "@dna/contracts"
import { Text, View, type ViewStyle } from "react-native"
import { ICONS } from "../components/Icon.tsx"
import { useTheme } from "../theme.tsx"

export type Message = { tone: FieldMessageTone; text: string }

const SPOKEN: Record<FieldMessageTone, string> = { error: "Error: ", success: "Success: ", info: "Info: " }

/** What a screen reader says for a message: the tone as a word, since the icon is decorative. */
export const spokenMessage = (m: Message) => `${SPOKEN[m.tone]}${m.text}`

/** The line under a field: the tone's icon, then the text. Errors are announced as alerts. Same as @dna/web. */
export function MessageLine({ message, style }: { message: Message; style?: ViewStyle }) {
  const { tokens, color } = useTheme()
  const tint = { error: color.fg.danger, success: color.fg.success, info: color.fg.info }[message.tone]
  const s = tokens.text["body.sm"]
  const Glyph = ICONS[FIELD_MESSAGE_ICONS[message.tone]]
  return (
    <View
      testID={`dna:Message:${message.tone}`}
      accessible
      accessibilityLabel={spokenMessage(message)}
      {...(message.tone === "error" && { role: "alert" as const })}
      style={{ flexDirection: "row", alignItems: "flex-start", gap: tokens.space["2xs"], flexShrink: 1, ...style }}
    >
      <View style={{ height: s.lineHeight, justifyContent: "center" }}>
        <Glyph size={tokens.iconSize.sm} color={tint} />
      </View>
      <Text style={{ ...s, fontWeight: s.fontWeight as "400", color: tint, flexShrink: 1 }}>{message.text}</Text>
    </View>
  )
}
