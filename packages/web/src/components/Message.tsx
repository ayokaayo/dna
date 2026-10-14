import { MessageContract, type InputPropsOf } from "@dna/contracts"
import { useId, useState, type ReactNode } from "react"
import { useCopy } from "../lib/copy.ts"
import { parseProps } from "../lib/contract.ts"
import { IconAction, IconActions, IconToggle, paragraphs } from "../lib/agent.tsx"
import { AiMark } from "./AiMark.tsx"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"
import { Markdown } from "./Markdown.tsx"
import { Sources } from "./Sources.tsx"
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
  const caret = streaming && <span aria-hidden className="motion-caret inline-block w-[0.5em] h-[1em] ms-3xs align-text-bottom bg-fg-default" />
  const markdown = (p.format ?? (p.role === "assistant" ? "markdown" : "plain")) === "markdown"
  const content = markdown ? (
    <Markdown text={p.text} {...(p.sources && { sources: p.sources })} tail={caret} />
  ) : (
    <div className="flex flex-col gap-sm min-w-none font-text text-body-md whitespace-pre-line break-words">
      {paras.map((para, i) => (
        <p key={i}>
          {para}
          {i === paras.length - 1 && caret}
        </p>
      ))}
    </div>
  )
  const body = paras.length > 0 && (user ? <div className="flex flex-col min-w-none px-md py-sm bg-bg-neutral rounded-md max-w-[85%]">{content}</div> : content)

  return (
    <article
      aria-labelledby={id}
      {...(streaming && { "aria-busy": true })}
      className={`flex flex-col gap-sm min-w-none text-fg-default ${user ? "items-end" : "items-stretch"}`}
      data-dna="Message"
      data-role={p.role}
      data-status={p.status}
    >
      <div className={`flex items-center gap-xs min-w-none ${user && !p.author ? "sr-only" : ""}`}>
        {!user && <AiMark label="AI" hideLabel size="md" />}
        <span id={id} className={`font-text truncate ${user ? "text-label-sm text-fg-muted" : "text-label-md"}`}>{author}</span>
        {p.time && <span className="font-text text-label-sm text-fg-subtle tabular-nums shrink-0">{p.time}</span>}
      </div>
      {props.work && <div className="flex flex-col gap-2xs min-w-none">{props.work}</div>}
      {streaming && paras.length === 0 && <ThinkingIndicator label={p.activity ?? "Thinking"} />}
      {body}
      {p.status === "stopped" && <p className="font-text text-label-sm text-fg-muted">Stopped</p>}
      {p.status === "error" && <ErrorLine text={p.error ?? "Something went wrong."} onRetry={props.onRetry} />}
      {p.sources && p.sources.length > 0 && <Sources label={p.sourcesLabel ?? "Sources"} items={p.sources} />}
      {props.children && <div className="flex flex-col gap-sm min-w-none">{props.children}</div>}
      {actions.length > 0 && (
        <IconActions label={`Actions on ${author}'s message`} align={user ? "end" : "start"}>
          {actions.map((a) => {
            if (a === "copy") {
              return (
                <IconAction
                  key={a}
                  label={copied ? "Copied" : "Copy"}
                  icon={copied ? "check" : "copy"}
                  onPress={() => {
                    copy(p.text)
                    props.onCopy?.(p.text)
                  }}
                />
              )
            }
            if (a === "retry") return <IconAction key={a} label="Retry" icon="refresh" onPress={() => props.onRetry?.()} />
            if (a === "edit") return <IconAction key={a} label="Edit" icon="pencil" onPress={() => props.onEdit?.()} />
            return (
              <span key={a} className="contents">
                <IconToggle label="Good response" icon="thumbs-up" isSelected={feedback === "up"} onChange={(on) => rate("up", on)} />
                <IconToggle label="Bad response" icon="thumbs-down" isSelected={feedback === "down"} onChange={(on) => rate("down", on)} />
              </span>
            )
          })}
        </IconActions>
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
