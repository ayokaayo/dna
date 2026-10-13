import { MessageContract, type InputPropsOf } from "@dna/contracts"
import { useId, useState, type ReactNode } from "react"
import { ToggleButton } from "react-aria-components"
import { useCopy } from "../lib/copy.ts"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { AiMark } from "./AiMark.tsx"
import { Button, button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"
import { ThinkingIndicator } from "./ThinkingIndicator.tsx"

export type MessageProps = InputPropsOf<typeof MessageContract> & {
  /** Rich output under the text. */
  children?: ReactNode
  /** What the agent did before answering, above the text. */
  work?: ReactNode
  onCopy?: (text: string) => void
  onRetry?: () => void
  onEdit?: () => void
  onFeedback?: (value: "up" | "down" | null) => void
}

type Action = NonNullable<MessageProps["actions"]>[number]
const DEFAULT_ACTIONS: Record<"user" | "assistant" | "system", Action[]> = { user: ["edit", "copy"], assistant: ["copy", "retry", "feedback"], system: [] }
const DEFAULT_AUTHOR = { user: "You", assistant: "Assistant", system: "System" }

/** A blank line starts a paragraph; single line breaks stay. */
const paragraphs = (text: string) => text.split(/\n\s*\n/).filter((s) => s.trim() !== "")

/** Toolbar buttons under a message: boxless and small, like a card's icon actions. */
const toggle = `${button({ variant: "tertiary", size: "sm", iconOnly: true })} data-selected:bg-bg-neutral-hover`

/**
 * One turn. The person's turn is a quiet box at the end of the row; the agent's is flush and full width with an
 * AI mark, since it holds code, plans and approvals. While streaming it is busy (a log reads it once, when done),
 * shows a caret, and has no actions.
 */
export function Message(props: MessageProps) {
  const p = parseProps(MessageContract, props)
  const id = useId()
  const [copied, copy] = useCopy()
  const [feedback, setFeedback] = useState(p.feedback ?? null)
  const author = p.author ?? DEFAULT_AUTHOR[p.role]
  const streaming = p.status === "streaming"
  const paras = paragraphs(p.text)

  if (p.role === "system") {
    return (
      <article aria-labelledby={id} className="flex justify-center px-md" data-dna="Message" data-role="system">
        <p id={id} className="font-text text-label-sm text-fg-muted text-center">
          {p.text}
          {p.time && <span className="text-fg-subtle">{` · ${p.time}`}</span>}
        </p>
      </article>
    )
  }

  const actions = streaming ? [] : (p.actions ?? DEFAULT_ACTIONS[p.role]).filter(
    // A failed answer has its own Retry and nothing to rate; empty text has nothing to copy.
    (a) => !(p.status === "error" && (a === "retry" || a === "feedback")) && !(a === "copy" && p.text.trim() === ""),
  )
  const rate = (value: "up" | "down", on: boolean) => {
    const next = on ? value : null
    setFeedback(next)
    props.onFeedback?.(next)
  }
  const user = p.role === "user"
  const body = paras.length > 0 && (
    <div className={`flex flex-col gap-sm min-w-none font-text text-body-md whitespace-pre-line break-words ${user ? "px-md py-sm bg-bg-neutral rounded-md max-w-[85%]" : ""}`}>
      {paras.map((para, i) => (
        <p key={i}>
          {para}
          {streaming && i === paras.length - 1 && <span aria-hidden className="motion-caret inline-block w-[0.5em] h-[1em] ms-3xs align-text-bottom bg-fg-default" />}
        </p>
      ))}
    </div>
  )

  return (
    <article
      aria-labelledby={id}
      {...(streaming && { "aria-busy": true })}
      className={`flex flex-col gap-xs min-w-none text-fg-default ${user ? "items-end" : "items-stretch"}`}
      data-dna="Message"
      data-role={p.role}
      data-status={p.status}
    >
      <div className={`flex items-center gap-xs min-w-none ${user && !p.author ? "sr-only" : ""}`}>
        {!user && <AiMark label="AI" hideLabel size="md" />}
        <span id={id} className={`font-text truncate ${user ? "text-label-sm text-fg-muted" : "text-label-md"}`}>{author}</span>
        {p.time && <span className="font-text text-label-sm text-fg-muted shrink-0">{p.time}</span>}
      </div>
      {props.work && <div className="flex flex-col gap-xs min-w-none">{props.work}</div>}
      {streaming && paras.length === 0 && <ThinkingIndicator label={p.activity ?? "Thinking"} />}
      {body}
      {p.status === "stopped" && <p className="font-text text-label-sm text-fg-muted">Stopped</p>}
      {p.status === "error" && <ErrorLine text={p.error ?? "Something went wrong."} onRetry={props.onRetry} />}
      {props.children && <div className="flex flex-col gap-sm min-w-none">{props.children}</div>}
      {actions.length > 0 && (
        <EnclosedContext value>
          <div role="toolbar" aria-label={`Actions on ${author}'s message`} className="flex items-center gap-3xs -ms-2xs">
            {actions.map((a) => {
              if (a === "copy") {
                return (
                  <Button
                    key={a}
                    label={copied ? "Copied" : "Copy"}
                    iconStart={copied ? "check" : "copy"}
                    hideLabel
                    variant="tertiary"
                    size="sm"
                    onPress={() => {
                      copy(p.text)
                      props.onCopy?.(p.text)
                    }}
                  />
                )
              }
              if (a === "retry") return <Button key={a} label="Retry" iconStart="refresh" hideLabel variant="tertiary" size="sm" onPress={() => props.onRetry?.()} />
              if (a === "edit") return <Button key={a} label="Edit" iconStart="pencil" hideLabel variant="tertiary" size="sm" onPress={() => props.onEdit?.()} />
              const Up = ICONS["thumbs-up"]
              const Down = ICONS["thumbs-down"]
              return (
                <span key={a} className="contents">
                  <ToggleButton aria-label="Good response" className={toggle} isSelected={feedback === "up"} onChange={(on) => rate("up", on)}>
                    <Up aria-hidden className="size-icon-sm" size="1em" />
                  </ToggleButton>
                  <ToggleButton aria-label="Bad response" className={toggle} isSelected={feedback === "down"} onChange={(on) => rate("down", on)}>
                    <Down aria-hidden className="size-icon-sm" size="1em" />
                  </ToggleButton>
                </span>
              )
            })}
          </div>
        </EnclosedContext>
      )}
      {copied && <span role="status" className="sr-only">Copied</span>}
    </article>
  )
}

/** Why the answer failed, and a Retry beside it. */
function ErrorLine({ text, onRetry }: { text: string; onRetry: (() => void) | undefined }) {
  const Glyph = ICONS["x-circle"]
  return (
    <div className="flex flex-wrap items-center gap-sm">
      <p className="flex items-start gap-2xs font-text text-body-sm text-fg-danger">
        <span aria-hidden className="flex items-center h-[1lh] shrink-0">
          <Glyph className="size-icon-sm" size="1em" />
        </span>
        <span>
          <span className="sr-only">Error: </span>
          {text}
        </span>
      </p>
      <Button label="Retry" iconStart="refresh" size="sm" onPress={() => onRetry?.()} />
    </div>
  )
}
