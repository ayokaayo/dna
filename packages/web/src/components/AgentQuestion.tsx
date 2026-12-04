import { AgentQuestionContract, type InputPropsOf } from "@dna/contracts"
import { useId, useState } from "react"
import { Button as AriaButton, ToggleButton } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { RequestHead, requestBox } from "../lib/agent.tsx"
import { Badge } from "./Badge.tsx"
import { Button } from "./Button.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"
import { TextField } from "./TextField.tsx"

export type AgentQuestionProps = InputPropsOf<typeof AgentQuestionContract> & {
  onAnswer?: (answer: { ids: string[]; text?: string }) => void
  onSkip?: () => void
}

/**
 * An option row: full width to the box's edges, a hairline above it, label and description; it fills on hover.
 * The rows share the box's stroke instead of drawing boxes of their own.
 */
const row = "list-row motion-colors flex items-start gap-xs w-full min-w-none px-md py-sm rule-top cursor-default select-none text-start bg-transparent"

/**
 * An agent asks before it goes on. A single choice answers with one press; with multiple, options are toggles
 * and Send sends them with any text in Something else. Once answered, the question keeps the answer under it.
 */
export function AgentQuestion(props: AgentQuestionProps) {
  const p = parseProps(AgentQuestionContract, props)
  const id = useId()
  const [picked, setPicked] = useState<string[]>([])
  const [text, setText] = useState("")
  const [given, setGiven] = useState<{ answer: string } | "skipped" | null>(null)
  const answered = given ?? (p.status === "answered" ? { answer: p.answer ?? "" } : p.status === "skipped" ? "skipped" : null)
  const send = (ids: string[], other: string) => {
    const trimmed = other.trim()
    if (ids.length === 0 && trimmed === "") return
    const labels = p.options.filter((o) => ids.includes(o.id)).map((o) => o.label)
    setGiven({ answer: [...labels, ...(trimmed ? [trimmed] : [])].join(", ") })
    props.onAnswer?.({ ids, ...(trimmed && { text: trimmed }) })
  }
  // With nothing under the options, the last row runs to the box's edge and the box's stroke closes it.
  const footer = p.multiple || p.allowOther || p.allowSkip
  const Arrow = ICONS["arrow-right"]
  const Check = ICONS.check
  return (
    <div role="group" aria-labelledby={id} className={requestBox} data-dna="AgentQuestion">
      <EnclosedContext value>
        <LineIcons>
          <RequestHead id={id} icon="chat" title={p.title} description={answered ? undefined : p.description} />
          {answered ? (
            <p role="status" className="flex items-center gap-2xs font-text text-body-sm text-fg-muted">
              {answered === "skipped" ? "Skipped" : (
                <>
                  <span>Answered:</span>
                  <span className="text-fg-default">{answered.answer}</span>
                </>
              )}
            </p>
          ) : (
            <>
              {p.options.length > 0 && (
                <div className={`flex flex-col -mx-md ${footer ? "rule-bottom" : "-mb-md"}`}>
                  {p.options.map((o) => {
                    const face = (on: boolean) => (
                      <>
                        {p.multiple && (
                          <span aria-hidden className="flex items-center h-[1lh] font-text text-body-md shrink-0">
                            <span className="check-control flex items-center justify-center size-icon-md rounded-sm" {...(on && { "data-checked": "" })}>
                              {on && <Check className="size-icon-sm" size="1em" weight="bold" />}
                            </span>
                          </span>
                        )}
                        <span className="flex flex-col gap-3xs flex-1 min-w-none">
                          <span className="flex flex-wrap items-center gap-xs font-text text-body-md">
                            {o.label}
                            {o.recommended && <Badge label="Recommended" tone="accent" />}
                          </span>
                          {o.description && <span className="font-text text-body-sm text-fg-muted">{o.description}</span>}
                        </span>
                        {!p.multiple && (
                          <span aria-hidden className="flex items-center h-[1lh] font-text text-body-md shrink-0 text-fg-muted">
                            <Arrow className="size-icon-sm" size="1em" />
                          </span>
                        )}
                      </>
                    )
                    return p.multiple ? (
                      <ToggleButton
                        key={o.id}
                        className={row}
                        isSelected={picked.includes(o.id)}
                        onChange={(on) => setPicked((now) => (on ? [...now, o.id] : now.filter((x) => x !== o.id)))}
                      >
                        {({ isSelected }) => face(isSelected)}
                      </ToggleButton>
                    ) : (
                      <AriaButton key={o.id} className={row} onPress={() => send([o.id], "")}>
                        {face(false)}
                      </AriaButton>
                    )
                  })}
                </div>
              )}
              {footer && (
                <div className="flex flex-wrap items-end gap-xs">
                  {p.allowOther ? (
                    <div className="flex-1 min-w-[16ch]">
                      <TextField label={p.options.length > 0 ? "Something else" : "Your answer"} placeholder="Type your answer" onChange={setText} />
                    </div>
                  ) : (
                    <span className="flex-1" />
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
                  {(p.multiple || p.allowOther) && (
                    <Button label="Send" variant="primary" isDisabled={picked.length === 0 && text.trim() === ""} onPress={() => send(picked, text)} />
                  )}
                </div>
              )}
            </>
          )}
        </LineIcons>
      </EnclosedContext>
    </div>
  )
}
