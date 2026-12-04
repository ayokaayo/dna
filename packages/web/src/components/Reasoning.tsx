import { ReasoningContract, type InputPropsOf } from "@dna/contracts"
import { useId, useState } from "react"
import { Button as AriaButton } from "react-aria-components"
import { paragraphs } from "../lib/agent.tsx"
import { parseProps } from "../lib/contract.ts"
import { ICONS, LineIcons } from "./Icon.tsx"
import { disclosure, fold } from "./ToolCall.tsx"

export type ReasoningProps = InputPropsOf<typeof ReasoningContract> & { onToggle?: (open: boolean) => void }

/** The agent's thinking folded under one line; opened, quiet paragraphs beside a rule. */
export function Reasoning(props: ReasoningProps) {
  const p = parseProps(ReasoningContract, props)
  const [open, setOpen] = useState(p.defaultExpanded)
  const panel = useId()
  const thinking = p.status === "thinking"
  const Brain = ICONS.brain
  const Chevron = ICONS["chevron-right"]
  const line = thinking ? "Thinking" : p.duration ? `Thought for ${p.duration}` : "Thought"
  const paras = paragraphs(p.text)
  return (
    <LineIcons>
      <div className="flex flex-col gap-xs min-w-none" data-dna="Reasoning">
        <AriaButton
          className={disclosure}
          aria-expanded={open}
          {...(open && { "aria-controls": panel })}
          isDisabled={paras.length === 0}
          onPress={() => {
            setOpen(!open)
            props.onToggle?.(!open)
          }}
        >
          <Brain aria-hidden className={`size-icon-sm shrink-0 ${thinking ? "motion-ghost" : ""}`} size="1em" />
          <span role={thinking ? "status" : undefined}>{line}</span>
          {paras.length > 0 && <Chevron aria-hidden data-chevron="" className="size-icon-sm shrink-0" size="1em" />}
        </AriaButton>
        {open && paras.length > 0 && (
          <div id={panel} className={`${fold} font-text text-body-sm text-fg-muted whitespace-pre-line`}>
            {paras.map((para, i) => <p key={i}>{para}</p>)}
          </div>
        )}
      </div>
    </LineIcons>
  )
}
