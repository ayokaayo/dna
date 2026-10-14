import { MessageContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState, type ReactNode } from "react"
import { Animated, Text, View } from "react-native"
import { useCopied } from "../lib/copy.ts"
import { IconAction, IconActions, IconToggle, paragraphs } from "../lib/agent.tsx"
import { useBlink } from "../lib/motion.ts"
import { useTheme } from "../theme.tsx"
import { AiMark } from "./AiMark.tsx"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"
import { Markdown } from "./Markdown.tsx"
import { Sources } from "./Sources.tsx"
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
  const markdown = (p.format ?? (p.role === "assistant" ? "markdown" : "plain")) === "markdown"
  const caret = streaming && (
    <Animated.Text aria-hidden style={[{ color: color.fg.default }, blink]}>
      {" ▍"}
    </Animated.Text>
  )
  return (
    <View
      testID="dna:Message"
      role="article"
      accessibilityLabel={author}
      accessibilityState={{ busy: streaming }}
      style={{ gap: tokens.space.sm, minWidth: 0, alignItems: user ? "flex-end" : "stretch" }}
    >
      {(!user || p.author || p.time) && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs }}>
          {!user && <AiMark label="AI" hideLabel size="md" />}
          {(!user || p.author) && <Text numberOfLines={1} style={{ ...t(user ? "label.sm" : "label.md"), color: user ? color.fg.muted : color.fg.default, flexShrink: 1 }}>{author}</Text>}
          {p.time && <Text style={{ ...t("label.sm"), color: color.fg.subtle, fontVariant: ["tabular-nums"] }}>{p.time}</Text>}
        </View>
      )}
      {props.work && <View style={{ gap: tokens.space["2xs"] }}>{props.work}</View>}
      {streaming && paras.length === 0 && <ThinkingIndicator label={p.activity ?? "Thinking"} />}
      {paras.length > 0 && (
        <View
          style={{
            gap: tokens.space.sm,
            ...(user && { maxWidth: "85%", paddingHorizontal: tokens.space.md, paddingVertical: tokens.space.sm, backgroundColor: color.bg.neutral, borderRadius: tokens.radius.md }),
          }}
        >
          {markdown ? (
            <Markdown text={p.text} {...(p.sources && { sources: p.sources })} tail={caret} />
          ) : (
            paras.map((para, i) => (
              <Text key={i} selectable style={{ ...body, color: color.fg.default }}>
                {para}
                {i === paras.length - 1 && caret}
              </Text>
            ))
          )}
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
      {p.sources && p.sources.length > 0 && <Sources label={p.sourcesLabel ?? "Sources"} items={p.sources} />}
      {props.children && <View style={{ gap: tokens.space.sm }}>{props.children}</View>}
      {actions.length > 0 && (
        <IconActions label={`Actions on ${author}'s message`} align={user ? "end" : "start"}>
          {actions.map((a) => {
            if (a === "copy") {
              return (
                <IconAction
                  key={a}
                  label={copied ? "Copied" : "Copy"}
                  icon={copied ? "check" : "copy"}
                  onPress={() => {
                    markCopied()
                    props.onCopy?.(p.text)
                  }}
                />
              )
            }
            if (a === "retry") return <IconAction key={a} label="Retry" icon="refresh" onPress={() => props.onRetry?.()} />
            if (a === "edit") return <IconAction key={a} label="Edit" icon="pencil" onPress={() => props.onEdit?.()} />
            return (
              <View key={a} style={{ flexDirection: "row", gap: tokens.space["3xs"] }}>
                <IconToggle label="Good response" icon="thumbs-up" on={feedback === "up"} onPress={() => rate("up")} />
                <IconToggle label="Bad response" icon="thumbs-down" on={feedback === "down"} onPress={() => rate("down")} />
              </View>
            )
          })}
        </IconActions>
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
