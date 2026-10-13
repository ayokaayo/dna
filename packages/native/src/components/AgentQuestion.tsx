import { AgentQuestionContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Pressable, Text, View } from "react-native"
import { RequestHead, useBox } from "../lib/agent.tsx"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useTheme } from "../theme.tsx"
import { Badge } from "./Badge.tsx"
import { Button } from "./Button.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"
import { TextField } from "./TextField.tsx"

export type AgentQuestionProps = InputPropsOf<typeof AgentQuestionContract> & {
  onAnswer?: (answer: { ids: string[]; text?: string }) => void
  onSkip?: () => void
}

/** An agent asks before it goes on, as on @dna/web: one press answers, or toggles and Send. */
export function AgentQuestion(props: AgentQuestionProps) {
  const p = parseProps(AgentQuestionContract, props)
  const { tokens, color } = useTheme()
  const box = useBox()
  const [picked, setPicked] = useState<string[]>([])
  const [text, setText] = useState("")
  const [given, setGiven] = useState<{ answer: string } | "skipped" | null>(null)
  const answered = given ?? (p.status === "answered" ? { answer: p.answer ?? "" } : p.status === "skipped" ? "skipped" : null)
  const t = (name: "body.md" | "body.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  const send = (ids: string[], other: string) => {
    const trimmed = other.trim()
    if (ids.length === 0 && trimmed === "") return
    const labels = p.options.filter((o) => ids.includes(o.id)).map((o) => o.label)
    setGiven({ answer: [...labels, ...(trimmed ? [trimmed] : [])].join(", ") })
    props.onAnswer?.({ ids, ...(trimmed && { text: trimmed }) })
  }
  const footer = p.multiple || p.allowOther || p.allowSkip
  const line = tokens.text["body.md"].lineHeight
  const Arrow = ICONS["arrow-right"]
  const Check = ICONS.check
  return (
    <View testID="dna:AgentQuestion" role="group" accessibilityLabel={p.title} style={{ ...box, gap: tokens.space.md }}>
      <EnclosedContext value>
        <LineIcons>
          <RequestHead icon="chat" title={p.title} description={answered ? undefined : p.description} />
          {answered ? (
            <Text accessibilityLiveRegion="polite" style={{ ...t("body.sm"), color: color.fg.muted }}>
              {answered === "skipped" ? "Skipped" : <>Answered: <Text style={{ color: color.fg.default }}>{answered.answer}</Text></>}
            </Text>
          ) : (
            <>
              {p.options.length > 0 && (
                <View style={{ marginHorizontal: -tokens.space.md, ...(footer ? { borderBottomWidth: tokens.borderWidth.default, borderBottomColor: color.border.default } : { marginBottom: -tokens.space.md }) }}>
                  {p.options.map((o) => {
                    const on = picked.includes(o.id)
                    return (
                      <Pressable
                        key={o.id}
                        role="button"
                        accessibilityLabel={`${o.label}${o.recommended ? ", recommended" : ""}${o.description ? `, ${o.description}` : ""}`}
                        {...(p.multiple && { accessibilityState: { selected: on } })}
                        onPress={() => (p.multiple ? setPicked((now) => (on ? now.filter((x) => x !== o.id) : [...now, o.id])) : send([o.id], ""))}
                        style={({ pressed }) => ({
                          flexDirection: "row",
                          alignItems: "flex-start",
                          gap: tokens.space.xs,
                          paddingHorizontal: tokens.space.md,
                          paddingVertical: tokens.space.sm,
                          borderTopWidth: tokens.borderWidth.default,
                          borderTopColor: color.border.default,
                          backgroundColor: pressed ? color.bg.neutral : "transparent",
                        })}
                      >
                        {p.multiple && (
                          <View style={{ height: line, justifyContent: "center" }}>
                            <View style={{ width: tokens.iconSize.md, height: tokens.iconSize.md, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.sm, borderWidth: tokens.borderWidth.default, borderColor: on ? color.bg["accent-focus"] : color.border.control, backgroundColor: on ? color.bg["accent-focus"] : color.bg.surface }}>
                              {on && <Check size={tokens.iconSize.sm} color={color.fg["on-accent"]} weight="bold" />}
                            </View>
                          </View>
                        )}
                        <View style={{ flex: 1, gap: tokens.space["3xs"] }}>
                          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: tokens.space.xs }}>
                            <Text style={{ ...t("body.md"), color: color.fg.default }}>{o.label}</Text>
                            {o.recommended && <Badge label="Recommended" tone="accent" />}
                          </View>
                          {o.description && <Text style={{ ...t("body.sm"), color: color.fg.muted }}>{o.description}</Text>}
                        </View>
                        {!p.multiple && (
                          <View style={{ height: line, justifyContent: "center" }}>
                            <Arrow size={tokens.iconSize.sm} color={color.fg.muted} />
                          </View>
                        )}
                      </Pressable>
                    )
                  })}
                </View>
              )}
              {footer && (
                <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap: tokens.space.xs }}>
                  {p.allowOther ? (
                    <View style={{ flexGrow: 1, flexBasis: 160 }}>
                      <TextField label={p.options.length > 0 ? "Something else" : "Your answer"} placeholder="Type your answer" onChange={setText} />
                    </View>
                  ) : (
                    <View style={{ flex: 1 }} />
                  )}
                  {p.allowSkip && (
                    <Button
                      label="Skip"
                      variant="tertiary"
                      onPress={() => {
                        setGiven("skipped")
                        props.onSkip?.()
                      }}
                    />
                  )}
                  {(p.multiple || p.allowOther) && <Button label="Send" variant="primary" isDisabled={picked.length === 0 && text.trim() === ""} onPress={() => send(picked, text)} />}
                </View>
              )}
            </>
          )}
        </LineIcons>
      </EnclosedContext>
    </View>
  )
}
