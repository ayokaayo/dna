import { ToolCallContract, type InputPropsOf } from "@dna/contracts"
import { useId, useState } from "react"
import { Button as AriaButton } from "react-aria-components"
import { StateMark, STATE_WORDS } from "../lib/agent.tsx"
import { parseProps } from "../lib/contract.ts"
import { CodeBlock } from "./CodeBlock.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"

export type ToolCallProps = InputPropsOf<typeof ToolCallContract> & { onToggle?: (open: boolean) => void }

/** The disclosure line shared by ToolCall and Reasoning: quiet text that darkens on hover, its chevron turning open. */
export const disclosure = "disclosure motion-colors flex items-center gap-xs min-w-none max-w-full py-3xs rounded-sm cursor-default text-start font-text text-label-md text-fg-muted"

/**
 * What a disclosure line opens: a rule down the middle of the line's mark, and content starting where the line's
 * words start.
 */
export const fold = "flex flex-col gap-xs min-w-none ms-[calc((var(--dna-size-icon-sm)-var(--dna-border-width-default))/2)] ps-[calc(var(--dna-size-icon-sm)/2+var(--dna-space-xs)-var(--dna-border-width-default)/2)] rule-start"

/**
 * One tool call in a line: its state mark, what it did (or its name in the code font), its time and a chevron.
 * Opened, the input and output show as code blocks under a rule.
 */
export function ToolCall(props: ToolCallProps) {
  const p = parseProps(ToolCallContract, props)
  const [open, setOpen] = useState(p.defaultExpanded)
  const panel = useId()
  const Chevron = ICONS["chevron-right"]
  const hasDetail = p.input !== undefined || p.output !== undefined || p.error !== undefined
  const name = p.title ?? p.name
  const face = (
    <>
      <StateMark state={p.status} />
      <span className="truncate min-w-none">
        {p.title ?? <span className="font-code">{p.name}</span>}
      </span>
      <span className="sr-only">{`, ${STATE_WORDS[p.status]}`}</span>
      {p.duration && <span className="shrink-0 text-fg-subtle tabular-nums">{p.duration}</span>}
      {hasDetail && <Chevron aria-hidden data-chevron="" className="size-icon-sm shrink-0" size="1em" />}
    </>
  )
  return (
    <LineIcons>
      <div role="group" aria-label={name} className="flex flex-col gap-xs min-w-none" data-dna="ToolCall" data-status={p.status}>
        {hasDetail ? (
          <AriaButton
            className={disclosure}
            aria-expanded={open}
            {...(open && { "aria-controls": panel })}
            onPress={() => {
              setOpen(!open)
              props.onToggle?.(!open)
            }}
          >
            {face}
          </AriaButton>
        ) : (
          <span className="flex items-center gap-xs min-w-none py-3xs font-text text-label-md text-fg-muted">{face}</span>
        )}
        {open && hasDetail && (
          <div id={panel} className={`${fold} pb-2xs`}>
            <p className="font-text text-label-sm text-fg-muted">
              Tool <span className="font-code text-fg-default">{p.name}</span>
            </p>
            {p.input !== undefined && p.input !== "" && <CodeBlock language="Input" code={p.input} wrap />}
            {p.error && <p className="font-text text-body-sm text-fg-danger"><span className="sr-only">Error: </span>{p.error}</p>}
            {p.output !== undefined && p.output !== "" && <CodeBlock language="Output" code={p.output} wrap />}
          </div>
        )}
      </div>
    </LineIcons>
  )
}
