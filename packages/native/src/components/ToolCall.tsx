import { parseProps, ToolCallContract, type InputPropsOf } from "@dna/contracts"
import { useState, type ReactNode } from "react"
import { Pressable, Text, View } from "react-native"
import { StateMark, STATE_WORDS } from "../lib/agent.tsx"
import { useTheme } from "../theme.tsx"
import { CodeBlock } from "./CodeBlock.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"
import { Hug } from "../lib/hug.tsx"

export type ToolCallProps = InputPropsOf<typeof ToolCallContract> & { onToggle?: (open: boolean) => void }

/** The disclosure line shared with Reasoning: quiet text, a chevron that turns when open. */
export function DisclosureLine({ label, open, onPress, disabled, children }: { label: string; open: boolean; onPress: () => void; disabled?: boolean; children: ReactNode }) {
  const { tokens, color } = useTheme()
  const Chevron = ICONS["chevron-right"]
  return (
    <Hug>
      <Pressable
        role="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open, disabled: !!disabled }}
        disabled={disabled}
        onPress={onPress}
        style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs, paddingVertical: tokens.space["3xs"], flexShrink: 1, minWidth: 0 }}
      >
        <LineIcons>
          {children}
          {!disabled && (
            <View style={{ transform: [{ rotate: open ? "90deg" : "0deg" }] }}>
              <Chevron size={tokens.iconSize.sm} color={open ? color.fg.default : color.fg.muted} />
            </View>
          )}
        </LineIcons>
      </Pressable>
    </Hug>
  )
}

/** What a disclosure line opens, as on @dna/web: a rule down the middle of the line's mark, content where its words start. */
export function useFold() {
  const { tokens, color } = useTheme()
  const border = tokens.borderWidth.default
  const mark = tokens.iconSize.sm
  return {
    gap: tokens.space.xs,
    marginLeft: (mark - border) / 2,
    paddingLeft: mark / 2 + tokens.space.xs - border / 2,
    borderLeftWidth: border,
    borderLeftColor: color.border.default,
  }
}

/** One tool call in a line, as on @dna/web; opened, its input and output. */
export function ToolCall(props: ToolCallProps) {
  const p = parseProps(ToolCallContract, props)
  const { tokens, color } = useTheme()
  const [open, setOpen] = useState(p.defaultExpanded)
  const hasDetail = p.input !== undefined || p.output !== undefined || p.error !== undefined
  const name = p.title ?? p.name
  const label = tokens.text["label.md"]
  const code = tokens.text["code.md"]
  const fold = useFold()
  const face = (
    <>
      <StateMark state={p.status} />
      <Text numberOfLines={1} style={{ ...label, fontWeight: label.fontWeight as "500", color: open ? color.fg.default : color.fg.muted, flexShrink: 1, ...(!p.title && { fontFamily: code.fontFamily }) }}>
        {name}
      </Text>
      {p.duration && <Text style={{ ...label, fontWeight: label.fontWeight as "500", color: color.fg.subtle }}>{p.duration}</Text>}
    </>
  )
  const spoken = `${name}, ${STATE_WORDS[p.status]}${p.duration ? `, ${p.duration}` : ""}`
  return (
    <View testID="dna:ToolCall" role="group" accessibilityLabel={name} style={{ gap: tokens.space.xs, minWidth: 0 }}>
      {hasDetail ? (
        <DisclosureLine
          label={spoken}
          open={open}
          onPress={() => {
            setOpen(!open)
            props.onToggle?.(!open)
          }}
        >
          {face}
        </DisclosureLine>
      ) : (
        <View accessible accessibilityLabel={spoken} style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs, paddingVertical: tokens.space["3xs"] }}>
          {face}
        </View>
      )}
      {open && hasDetail && (
        <View style={{ ...fold, paddingBottom: tokens.space["2xs"] }}>
          {p.input ? <CodeBlock language="Input" code={p.input} wrap /> : null}
          {p.error && <Text style={{ ...tokens.text["body.sm"], fontWeight: "400", color: color.fg.danger }}>{p.error}</Text>}
          {p.output ? <CodeBlock language="Output" code={p.output} wrap /> : null}
        </View>
      )}
    </View>
  )
}
