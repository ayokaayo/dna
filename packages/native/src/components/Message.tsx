import { MessageContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState, type ReactNode } from "react"
import { Animated, Pressable, Text, View } from "react-native"
import { useCopied } from "../lib/copy.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useBlink } from "../lib/motion.ts"
import { useTheme } from "../theme.tsx"
import { AiMark } from "./AiMark.tsx"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"
import { ThinkingIndicator } from "./ThinkingIndicator.tsx"

export type MessageProps = InputPropsOf<typeof MessageContract> & {
  children?: ReactNode
  work?: ReactNode
  /** Write the clipboard here (such as with expo-clipboard); React Native has none of its own. */
  onCopy?: (text: string) => void
  onRetry?: () => void
  onEdit?: () => void
  onFeedback?: (value: "up" | "down" | null) => void
}

type Action = NonNullable<MessageProps["actions"]>[number]
const DEFAULT_ACTIONS: Record<"user" | "assistant" | "system", Action[]> = { user: ["edit", "copy"], assistant: ["copy", "retry", "feedback"], system: [] }
const DEFAULT_AUTHOR = { user: "You", assistant: "Assistant", system: "System" }
const paragraphs = (text: string) => text.split(/\n\s*\n/).filter((s) => s.trim() !== "")

/** One turn, as on @dna/web: the person's in a quiet box at the end, the agent's flush with an AI mark. */
export function Message(props: MessageProps) {
  const p = parseProps(MessageContract, props)
  const { tokens, color } = useTheme()
  const [copied, markCopied] = useCopied()
  const [feedback, setFeedback] = useState(p.feedback ?? null)
  const blink = useBlink()
  const author = p.author ?? DEFAULT_AUTHOR[p.role]
  const streaming = p.status === "streaming"
  const paras = paragraphs(p.text)
  const t = (name: "body.md" | "body.sm" | "label.md" | "label.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })

  if (p.role === "system") {
    return (
      <View testID="dna:Message" role="article" accessibilityLabel={p.text} style={{ alignItems: "center", paddingHorizontal: tokens.space.md }}>
        <Text style={{ ...t("label.sm"), color: color.fg.muted, textAlign: "center" }}>
          {p.text}
          {p.time ? ` · ${p.time}` : ""}
        </Text>
      </View>
    )
  }

  const user = p.role === "user"
  const actions = streaming ? [] : (p.actions ?? DEFAULT_ACTIONS[p.role]).filter(
    // A failed answer has its own Retry and nothing to rate; empty text has nothing to copy.
    (a) => !(p.status === "error" && (a === "retry" || a === "feedback")) && !(a === "copy" && p.text.trim() === ""),
  )
  const rate = (value: "up" | "down") => {
    const next = feedback === value ? null : value
    setFeedback(next)
    props.onFeedback?.(next)
  }
  const body = t("body.md")
  return (
    <View
      testID="dna:Message"
      role="article"
      accessibilityLabel={author}
      accessibilityState={{ busy: streaming }}
      style={{ gap: tokens.space.xs, minWidth: 0, alignItems: user ? "flex-end" : "stretch" }}
    >
      {(!user || p.author || p.time) && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs }}>
          {!user && <AiMark label="AI" hideLabel size="md" />}
          {(!user || p.author) && <Text numberOfLines={1} style={{ ...t(user ? "label.sm" : "label.md"), color: user ? color.fg.muted : color.fg.default, flexShrink: 1 }}>{author}</Text>}
          {p.time && <Text style={{ ...t("label.sm"), color: color.fg.muted }}>{p.time}</Text>}
        </View>
      )}
      {props.work && <View style={{ gap: tokens.space.xs }}>{props.work}</View>}
      {streaming && paras.length === 0 && <ThinkingIndicator label={p.activity ?? "Thinking"} />}
      {paras.length > 0 && (
        <View
          style={{
            gap: tokens.space.sm,
            ...(user && { maxWidth: "85%", paddingHorizontal: tokens.space.md, paddingVertical: tokens.space.sm, backgroundColor: color.bg.neutral, borderRadius: tokens.radius.md }),
          }}
        >
          {paras.map((para, i) => (
            <Text key={i} selectable style={{ ...body, color: color.fg.default }}>
              {para}
              {streaming && i === paras.length - 1 && (
                <Animated.Text aria-hidden style={[{ color: color.fg.default }, blink]}>
                  {" ▍"}
                </Animated.Text>
              )}
            </Text>
          ))}
        </View>
      )}
      {p.status === "stopped" && <Text style={{ ...t("label.sm"), color: color.fg.muted }}>Stopped</Text>}
      {p.status === "error" && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: tokens.space.sm }}>
          <View accessible accessibilityLabel={`Error: ${p.error ?? "Something went wrong."}`} style={{ flexDirection: "row", gap: tokens.space["2xs"], flexShrink: 1 }}>
            <ErrorGlyph />
            <Text style={{ ...t("body.sm"), color: color.fg.danger, flexShrink: 1 }}>{p.error ?? "Something went wrong."}</Text>
          </View>
          <Button label="Retry" iconStart="refresh" size="sm" onPress={() => props.onRetry?.()} />
        </View>
      )}
      {props.children && <View style={{ gap: tokens.space.sm }}>{props.children}</View>}
      {actions.length > 0 && (
        <EnclosedContext value>
          <View role="toolbar" accessibilityLabel={`Actions on ${author}'s message`} style={{ flexDirection: "row", gap: tokens.space["3xs"], marginLeft: user ? 0 : -tokens.space["2xs"] }}>
            {actions.map((a) => {
              if (a === "copy") {
                return (
                  <Button
                    key={a}
                    label={copied ? "Copied" : "Copy"}
                    iconStart={copied ? "check" : "copy"}
                    hideLabel
                    variant="tertiary"
                    size="sm"
                    onPress={() => {
                      markCopied()
                      props.onCopy?.(p.text)
                    }}
                  />
                )
              }
              if (a === "retry") return <Button key={a} label="Retry" iconStart="refresh" hideLabel variant="tertiary" size="sm" onPress={() => props.onRetry?.()} />
              if (a === "edit") return <Button key={a} label="Edit" iconStart="pencil" hideLabel variant="tertiary" size="sm" onPress={() => props.onEdit?.()} />
              return (
                <View key={a} style={{ flexDirection: "row", gap: tokens.space["3xs"] }}>
                  <Toggle label="Good response" icon="thumbs-up" on={feedback === "up"} onPress={() => rate("up")} />
                  <Toggle label="Bad response" icon="thumbs-down" on={feedback === "down"} onPress={() => rate("down")} />
                </View>
              )
            })}
          </View>
        </EnclosedContext>
      )}
    </View>
  )
}

function ErrorGlyph() {
  const { tokens, color } = useTheme()
  const Glyph = ICONS["x-circle"]
  return (
    <View aria-hidden style={{ height: tokens.text["body.sm"].lineHeight, justifyContent: "center" }}>
      <Glyph size={tokens.iconSize.sm} color={color.fg.danger} />
    </View>
  )
}

/** A rating button: boxless and small, filled while it is the rating given. */
function Toggle({ label, icon, on, onPress }: { label: string; icon: "thumbs-up" | "thumbs-down"; on: boolean; onPress: () => void }) {
  const { tokens, color } = useTheme()
  const Glyph = ICONS[icon]
  const size = tokens.controlSize.sm
  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={({ pressed }) => ({
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: tokens.radius.md,
        backgroundColor: on || pressed ? color.bg["neutral-hover"] : "transparent",
      })}
    >
      <Glyph size={tokens.iconSize.sm} color={color.fg.default} />
    </Pressable>
  )
}
