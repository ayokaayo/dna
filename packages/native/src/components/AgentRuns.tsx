import { AgentRunsContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Pressable, Text, View } from "react-native"
import { StateMark, STATE_WORDS, type WorkState } from "../lib/agent.tsx"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"

export type AgentRunsProps = InputPropsOf<typeof AgentRunsContract> & {
  onOpen?: (id: string) => void
  onStop?: (id: string) => void
}
type Run = AgentRunsProps["runs"][number]

const GROUPS = [
  { key: "waiting", label: "Needs you", has: (r: Run) => r.status === "waiting" },
  { key: "running", label: "Running", has: (r: Run) => r.status === "running" },
  { key: "finished", label: "Finished", has: (r: Run) => r.status === "done" || r.status === "failed" || r.status === "stopped" },
] as const

const STATE: Record<Exclude<Run["status"], "waiting">, WorkState> = { running: "running", done: "done", failed: "failed", stopped: "skipped" }
const WORDS: Record<Run["status"], string> = { waiting: "Needs you", running: STATE_WORDS.running, done: STATE_WORDS.done, failed: STATE_WORDS.failed, stopped: "Stopped" }

/** Background agents as an inbox, as on @dna/web: who needs the person first (Review), then running (Stop), then finished. */
export function AgentRuns(props: AgentRunsProps) {
  const p = parseProps(AgentRunsContract, props)
  const { tokens, color } = useTheme()
  const t = (name: "heading.sm" | "label.sm" | "label.md" | "body.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  const groups = GROUPS.map((g) => ({ ...g, runs: p.runs.filter(g.has) })).filter((g) => g.runs.length > 0)
  const Hand = ICONS.hand
  return (
    <View testID="dna:AgentRuns" role="region" accessibilityLabel={p.title} style={{ gap: tokens.space.md }}>
      <EnclosedContext value>
        <Text role="heading" aria-level={2} style={{ ...t("heading.sm"), color: color.fg.default }}>{p.title}</Text>
        {groups.length === 0 ? (
          <Text style={{ ...t("body.sm"), color: color.fg.muted }}>{p.emptyTitle}</Text>
        ) : (
          groups.map((g) => (
            <View key={g.key} role="list" accessibilityLabel={`${g.label}, ${g.runs.length}`}>
              <Text aria-hidden style={{ ...t("label.sm"), color: color.fg.muted }}>{`${g.label} · ${g.runs.length}`}</Text>
              {g.runs.map((run) => {
                const progress = run.progress && `${Math.min(run.progress.done, run.progress.total)} of ${run.progress.total}`
                const line = [run.detail, progress].filter(Boolean).join(" · ")
                return (
                  <View key={run.id} role="listitem" style={{ flexDirection: "row", alignItems: "flex-start", gap: tokens.space.sm, paddingVertical: tokens.space.xs }}>
                    <View style={{ height: tokens.text["label.md"].lineHeight, justifyContent: "center" }}>
                      {run.status === "waiting" ? (
                        <View aria-hidden>
                          <LineIcons>
                            <Hand size={tokens.iconSize.sm} color={color.fg.warning} />
                          </LineIcons>
                        </View>
                      ) : (
                        <StateMark state={STATE[run.status]} />
                      )}
                    </View>
                    {/* A phone is narrow, so the time and action sit under the run, as on @dna/web below the medium size class. */}
                    <View style={{ flex: 1, gap: tokens.space.xs }}>
                      <Pressable
                        role="button"
                        accessibilityLabel={`${WORDS[run.status]}: ${run.title}${line ? `. ${line}` : ""}`}
                        onPress={() => props.onOpen?.(run.id)}
                        style={{ gap: tokens.space["3xs"] }}
                      >
                        <Text style={{ ...t("label.md"), color: color.fg.default }}>{run.title}</Text>
                        {line !== "" && <Text style={{ ...t("body.sm"), color: run.status === "failed" ? color.fg.danger : color.fg.muted }}>{line}</Text>}
                      </Pressable>
                      {(run.updated || run.status === "waiting" || run.status === "running") && (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.sm }}>
                          {run.updated && <Text style={{ ...t("label.sm"), color: color.fg.subtle, fontVariant: ["tabular-nums"] }}>{run.updated}</Text>}
                          {run.status === "waiting" && <Button label={p.reviewLabel} size="sm" onPress={() => props.onOpen?.(run.id)} />}
                          {run.status === "running" && (
                            <Pressable role="button" accessibilityLabel={`Stop ${run.title}`} hitSlop={tokens.space.xs} onPress={() => props.onStop?.(run.id)}>
                              <Text style={{ ...t("label.md"), color: color.fg.default }}>Stop</Text>
                            </Pressable>
                          )}
                        </View>
                      )}
                    </View>
                  </View>
                )
              })}
            </View>
          ))
        )}
      </EnclosedContext>
    </View>
  )
}
