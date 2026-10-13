import { AgentQuestionContract, type InputPropsOf } from "@dna/contracts"
import { useId, useState } from "react"
import { Button as AriaButton, ToggleButton } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { textStyle } from "../lib/text.ts"
import { Badge } from "./Badge.tsx"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"
import { TextField } from "./TextField.tsx"

export type AgentQuestionProps = InputPropsOf<typeof AgentQuestionContract> & {
  onAnswer?: (answer: { ids: string[]; text?: string }) => void
  onSkip?: () => void
}

/** An option row: outlined, full width, label and description; a toggle fills while picked. */
const row = [
  "stroke-control motion-press flex items-start gap-sm w-full min-w-none px-md py-sm rounded-md cursor-default select-none text-start",
  "bg-transparent text-fg-default data-pressed:bg-bg-neutral data-selected:bg-bg-neutral",
].join(" ")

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
  const Ask = ICONS.chat
  const Arrow = ICONS["arrow-right"]
  const Check = ICONS.check
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-sm min-w-none p-md bg-bg-surface stroke border-border-default rounded-md text-fg-default" data-dna="AgentQuestion">
      <EnclosedContext value>
        <div className="flex items-start gap-sm">
          <Ask aria-hidden className="size-icon-md shrink-0 text-fg-muted" size="1em" />
          <div className="flex flex-col gap-2xs min-w-none">
            <p id={id} className={textStyle["heading.sm"]}>{p.title}</p>
            {p.description && !answered && <p className="font-text text-body-sm text-fg-muted">{p.description}</p>}
          </div>
        </div>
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
              <div className="flex flex-col gap-xs">
                {p.options.map((o) => {
                  const face = (on: boolean) => (
                    <>
                      {p.multiple && (
                        <span aria-hidden className={`check-control flex items-center justify-center size-icon-md shrink-0 rounded-sm`} {...(on && { "data-checked": "" })}>
                          {on && <Check className="size-icon-sm" size="1em" weight="bold" />}
                        </span>
                      )}
                      <span className="flex flex-col gap-3xs flex-1 min-w-none">
                        <span className="flex flex-wrap items-center gap-xs font-text text-label-md">
                          {o.label}
                          {o.recommended && <Badge label="Recommended" tone="accent" />}
                        </span>
                        {o.description && <span className="font-text text-body-sm text-fg-muted">{o.description}</span>}
                      </span>
                      {!p.multiple && <Arrow aria-hidden className="size-icon-sm shrink-0 text-fg-muted self-center" size="1em" />}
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
            {p.allowOther && <TextField label={p.options.length > 0 ? "Something else" : "Your answer"} placeholder="Type your answer" onChange={setText} />}
            {(p.multiple || p.allowOther || p.allowSkip) && (
              <div className="flex flex-wrap items-center justify-end gap-xs">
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
                  <Button label="Send" variant="primary" iconEnd="send" isDisabled={picked.length === 0 && text.trim() === ""} onPress={() => send(picked, text)} />
                )}
              </div>
            )}
          </>
        )}
      </EnclosedContext>
    </div>
  )
}
