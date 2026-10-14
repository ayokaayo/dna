import { DiffReviewContract, parseProps, type DiffLineKind, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { ScrollView, Text, View } from "react-native"
import { IconAction, IconActions, RequestHead, useBox } from "../lib/agent.tsx"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"

type Decision = "pending" | "accepted" | "rejected"

export type DiffReviewProps = InputPropsOf<typeof DiffReviewContract> & {
  onDecide?: (choice: { hunkId: string; decision: Decision }) => void
}

const SIGN: Record<DiffLineKind, string> = { context: " ", add: "+", remove: "−" }
const WORD: Record<DiffLineKind, string | null> = { context: null, add: "Added", remove: "Removed" }
const DONE = {
  accepted: { word: "Accepted", icon: "check-circle", tone: "success" },
  rejected: { word: "Rejected", icon: "x-circle", tone: "muted" },
} as const

/** An agent's proposed edits, as on @dna/web: each change on the sunken fill with tinted lines, Reject and Accept quiet in its bar. */
export function DiffReview(props: DiffReviewProps) {
  const p = parseProps(DiffReviewContract, props)
  const { tokens, color } = useTheme()
  const box = useBox()
  const hunks = p.files.flatMap((f) => f.hunks)
  const [decisions, setDecisions] = useState<Record<string, Decision>>(() => Object.fromEntries(hunks.map((h) => [h.id, h.decision])))
  // Decisions passed in win when they change, as on @dna/web.
  const given = hunks.map((h) => `${h.id}:${h.decision}`).join(" ")
  const [seen, setSeen] = useState(given)
  if (seen !== given) {
    setSeen(given)
    setDecisions(Object.fromEntries(hunks.map((h) => [h.id, h.decision])))
  }
  const decide = (hunkId: string, decision: Decision) => {
    setDecisions((d) => ({ ...d, [hunkId]: decision }))
    props.onDecide?.({ hunkId, decision })
  }
  const open = hunks.filter((h) => decisions[h.id] === "pending")
  const accepted = hunks.filter((h) => decisions[h.id] === "accepted").length
  const rejected = hunks.filter((h) => decisions[h.id] === "rejected").length
  const count = (kind: DiffLineKind) => hunks.reduce((n, h) => n + h.lines.filter((l) => l.kind === kind).length, 0)
  const label = { ...tokens.text["label.sm"], fontWeight: tokens.text["label.sm"].fontWeight as "400" }
  const labelMd = { ...tokens.text["label.md"], fontWeight: tokens.text["label.md"].fontWeight as "400" }
  const code = { ...tokens.text["code.md"], fontWeight: tokens.text["code.md"].fontWeight as "400" }
  const added = count("add")
  const removed = count("remove")
  const FileGlyph = ICONS.file
  return (
    <View testID="dna:DiffReview" role="group" accessibilityLabel={p.title} style={{ ...box, gap: tokens.space.md }}>
      <EnclosedContext value>
        <RequestHead
          icon="code"
          title={p.title}
          description={p.description}
          end={
            <View accessible accessibilityLabel={`${added} added, ${removed} removed`} style={{ flexDirection: "row", gap: tokens.space.xs }}>
              <Text style={{ ...label, fontFamily: code.fontFamily, color: color.fg.success }}>+{added}</Text>
              <Text style={{ ...label, fontFamily: code.fontFamily, color: color.fg.danger }}>−{removed}</Text>
            </View>
          }
        />
        {p.files.map((file) => (
          <View key={file.path} style={{ gap: tokens.space.md }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs }}>
              <LineIcons>
                <FileGlyph size={tokens.iconSize.sm} color={color.fg.muted} />
              </LineIcons>
              <Text numberOfLines={1} style={{ ...label, fontFamily: code.fontFamily, color: color.fg.muted, flexShrink: 1 }}>{file.path}</Text>
            </View>
            {file.hunks.map((h) => {
              const n = hunks.findIndex((x) => x.id === h.id) + 1
              const decision = decisions[h.id] ?? "pending"
              const done = decision === "pending" ? null : DONE[decision]
              const Done = done ? ICONS[done.icon] : null
              return (
                <View
                  key={h.id}
                  testID="dna:DiffHunk"
                  role="group"
                  accessibilityLabel={`Change ${n} of ${hunks.length}, in ${file.path}`}
                  style={{ backgroundColor: color.bg.sunken, borderWidth: tokens.borderWidth.default, borderColor: color.border.default, borderRadius: tokens.radius.md, overflow: "hidden", paddingBottom: tokens.space["2xs"] }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.sm, minHeight: tokens.controlSize.sm, paddingStart: tokens.space.md, paddingEnd: tokens.space.sm, paddingTop: tokens.space["3xs"] }}>
                    <Text numberOfLines={1} style={{ ...label, fontFamily: code.fontFamily, color: color.fg.muted, flex: 1 }}>{h.header ?? ""}</Text>
                    {done && Done ? (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"] }}>
                        <View accessible accessibilityLiveRegion="polite" style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"] }}>
                          <LineIcons>
                            <Done size={tokens.iconSize.sm} color={color.fg[done.tone]} />
                          </LineIcons>
                          <Text style={{ ...labelMd, color: color.fg[done.tone] }}>{done.word}</Text>
                        </View>
                        {!p.isLocked && <Button label="Undo" size="sm" variant="tertiary" onPress={() => decide(h.id, "pending")} />}
                      </View>
                    ) : (
                      !p.isLocked && (
                        <IconActions label="Decide this change" align="end">
                          <IconAction label={p.rejectLabel} icon="x" onPress={() => decide(h.id, "rejected")} />
                          <IconAction label={p.acceptLabel} icon="check" onPress={() => decide(h.id, "accepted")} />
                        </IconActions>
                      )
                    )}
                  </View>
                  {/* flexGrow on the content lets short hunks' tints span the full width; a percentage min-width has no width to resolve against here. */}
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
                    <View style={{ flexGrow: 1 }}>
                      {h.lines.map((l, i) => {
                        // A rejected change drops its tints and goes quiet, as on @dna/web.
                        const tint = decision === "rejected" ? undefined : l.kind === "add" ? color.bg["success-subtle"] : l.kind === "remove" ? color.bg["danger-subtle"] : undefined
                        const word = WORD[l.kind]
                        return (
                          <View key={i} accessible accessibilityLabel={word ? `${word}: ${l.text}` : l.text} style={{ flexDirection: "row", backgroundColor: tint }}>
                            <Text style={{ ...code, color: color.fg.muted, width: 28, textAlign: "center" }}>{SIGN[l.kind]}</Text>
                            <Text style={{ ...code, color: decision === "rejected" ? color.fg.subtle : color.fg.default, paddingRight: tokens.space.md }}>{l.text || " "}</Text>
                          </View>
                        )
                      })}
                    </View>
                  </ScrollView>
                </View>
              )
            })}
          </View>
        ))}
        {open.length > 1 && !p.isLocked ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: tokens.space.xs }}>
            <Button label={`${p.rejectLabel} all`} size="sm" onPress={() => open.forEach((h) => decide(h.id, "rejected"))} />
            <Button label={`${p.acceptLabel} all`} size="sm" variant="primary" onPress={() => open.forEach((h) => decide(h.id, "accepted"))} />
          </View>
        ) : (
          (open.length === 0 || p.isLocked) && (
            <Text accessibilityLiveRegion="polite" style={{ ...labelMd, color: color.fg.muted }}>
              {[accepted && `${accepted} accepted`, rejected && `${rejected} rejected`, open.length && `${open.length} not decided`].filter(Boolean).join(", ")}
            </Text>
          )
        )}
      </EnclosedContext>
    </View>
  )
}
