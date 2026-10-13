import { parseProps, ReasoningContract, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Text, View } from "react-native"
import { paragraphs } from "../lib/agent.tsx"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"
import { DisclosureLine } from "./ToolCall.tsx"

export type ReasoningProps = InputPropsOf<typeof ReasoningContract> & { onToggle?: (open: boolean) => void }

/** The agent's thinking folded under one line, as on @dna/web. */
export function Reasoning(props: ReasoningProps) {
  const p = parseProps(ReasoningContract, props)
  const { tokens, color } = useTheme()
  const [open, setOpen] = useState(p.defaultExpanded)
  const thinking = p.status === "thinking"
  const line = thinking ? "Thinking" : p.duration ? `Thought for ${p.duration}` : "Thought"
  const paras = paragraphs(p.text)
  const label = tokens.text["label.md"]
  const body = tokens.text["body.sm"]
  const Brain = ICONS.brain
  return (
    <View testID="dna:Reasoning" style={{ gap: tokens.space.xs, minWidth: 0 }}>
      <DisclosureLine
        label={line}
        open={open}
        disabled={paras.length === 0}
        onPress={() => {
          setOpen(!open)
          props.onToggle?.(!open)
        }}
      >
        <Brain size={tokens.iconSize.sm} color={color.fg.muted} />
        <Text {...(thinking && { accessibilityLiveRegion: "polite" as const })} style={{ ...label, fontWeight: label.fontWeight as "500", color: open ? color.fg.default : color.fg.muted }}>{line}</Text>
      </DisclosureLine>
      {open && paras.length > 0 && (
        <View style={{ gap: tokens.space.sm, paddingLeft: tokens.space.md, marginLeft: tokens.space["2xs"], borderLeftWidth: tokens.borderWidth.default, borderLeftColor: color.border.default }}>
          {paras.map((para, i) => (
            <Text key={i} style={{ ...body, fontWeight: body.fontWeight as "400", color: color.fg.muted }}>{para}</Text>
          ))}
        </View>
      )}
    </View>
  )
}
