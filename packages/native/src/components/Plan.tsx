import { parseProps, PlanContract, type InputPropsOf } from "@dna/contracts"
import { Text, View } from "react-native"
import { RequestHead, StateMark, STATE_WORDS, useBox } from "../lib/agent.tsx"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"

export type PlanProps = InputPropsOf<typeof PlanContract> & { onRun?: () => void; onEdit?: () => void }

/** Steps an agent will take or is taking, as on @dna/web. */
export function Plan(props: PlanProps) {
  const p = parseProps(PlanContract, props)
  const { tokens, color } = useTheme()
  const box = useBox()
  const done = p.steps.filter((s) => s.status === "done").length
  const t = (name: "heading.sm" | "body.sm" | "body.md" | "label.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  return (
    <View testID="dna:Plan" role="group" accessibilityLabel={p.title} {...(!p.isDraft && { accessibilityHint: `${done} of ${p.steps.length} done` })} style={{ ...box, gap: tokens.space.md }}>
      <EnclosedContext value>
        <RequestHead
          icon="list-checks"
          title={p.title}
          end={!p.isDraft && <Text style={{ ...t("label.sm"), color: color.fg.muted, fontVariant: ["tabular-nums"] }}>{`${done} of ${p.steps.length} done`}</Text>}
        />
        <View role="list" style={{ gap: tokens.space.sm }}>
          {p.steps.map((s) => (
            <View key={s.id} role="listitem" accessible accessibilityLabel={`${STATE_WORDS[s.status]}: ${s.label}${s.description ? `. ${s.description}` : ""}`} style={{ flexDirection: "row", gap: tokens.space.xs }}>
              <View style={{ width: tokens.iconSize.md, height: tokens.text["body.md"].lineHeight, alignItems: "center", justifyContent: "center" }}>
                <StateMark state={s.status} />
              </View>
              <View style={{ flex: 1, gap: tokens.space["3xs"] }}>
                <Text style={{ ...t("body.md"), color: s.status === "done" || s.status === "skipped" ? color.fg.muted : color.fg.default, textDecorationLine: s.status === "skipped" ? "line-through" : "none" }}>{s.label}</Text>
                {s.description && <Text style={{ ...t("body.sm"), color: s.status === "failed" ? color.fg.danger : color.fg.muted }}>{s.description}</Text>}
              </View>
            </View>
          ))}
        </View>
        {p.isDraft && (
          <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: tokens.space.xs }}>
            <Button label="Edit" size="sm" onPress={() => props.onEdit?.()} />
            <Button label={p.runLabel} iconStart="play" variant="primary" size="sm" onPress={() => props.onRun?.()} />
          </View>
        )}
      </EnclosedContext>
    </View>
  )
}
