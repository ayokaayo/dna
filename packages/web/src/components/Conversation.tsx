import { ConversationContract, type InputPropsOf } from "@dna/contracts"
import { Children, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { textStyle } from "../lib/text.ts"
import { DnaSignatureMark } from "./BrandMark.tsx"
import { Button } from "./Button.tsx"

export type ConversationProps = InputPropsOf<typeof ConversationContract> & {
  /** The messages, oldest first. */
  children?: ReactNode
  /** Shown under the empty title while there are no messages. */
  suggestions?: ReactNode
  /** The PromptInput, pinned under the transcript. */
  composer?: ReactNode
}

/** How close to the bottom, in pixels, still counts as reading the latest message. */
const STICK_PX = 48

/**
 * The transcript scrolls on its own and keeps to the newest message while the person is at the bottom. Scrolled
 * up, it stays put and offers Jump to latest. Transcript and composer share the reading measure (size.content.md).
 */
export function Conversation(props: ConversationProps) {
  const p = parseProps(ConversationContract, props)
  const scroller = useRef<HTMLDivElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const [atBottom, setAtBottom] = useState(true)
  const stick = useRef(true)
  const empty = Children.toArray(props.children).length === 0

  const toBottom = () => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }
  // New content (a message, or a streaming one growing) keeps the view at the bottom, unless the person scrolled up.
  useLayoutEffect(() => {
    if (stick.current) toBottom()
  })
  useEffect(() => {
    const el = log.current
    if (!el || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => stick.current && toBottom())
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="flex flex-col h-full min-h-none min-w-none text-fg-default" data-dna="Conversation">
      <div
        ref={scroller}
        className="flex-1 min-h-none overflow-y-auto"
        onScroll={(e) => {
          const el = e.currentTarget
          const bottom = el.scrollHeight - el.scrollTop - el.clientHeight <= STICK_PX
          stick.current = bottom
          setAtBottom(bottom)
        }}
      >
        <div ref={log} role="log" aria-label={p.label} aria-live="polite" className="flex flex-col gap-lg mx-auto w-full max-w-content-md px-md py-lg">
          {empty ? (
            <div className="flex flex-col items-center gap-md py-2xl text-center">
              <DnaSignatureMark />
              <div className="flex flex-col items-center gap-2xs">
                <h2 className={textStyle["heading.md"]}>{p.emptyTitle}</h2>
                {p.emptyDescription && <p className="font-text text-body-sm text-fg-muted max-w-[48ch]">{p.emptyDescription}</p>}
              </div>
              {props.suggestions && <div className="flex justify-center">{props.suggestions}</div>}
            </div>
          ) : (
            props.children
          )}
        </div>
      </div>
      {!atBottom && (
        // A zero-height strip on the transcript's bottom edge, so the button floats just above the composer.
        <div className="relative h-none">
          <div className="absolute bottom-sm inset-x-none flex justify-center pointer-events-none">
            <span className="pointer-events-auto bg-bg-canvas rounded-md shadow-overlay">
              <Button
                label="Jump to latest"
                iconStart="arrow-down"
                size="sm"
                onPress={() => {
                  stick.current = true
                  setAtBottom(true)
                  toBottom()
                }}
              />
            </span>
          </div>
        </div>
      )}
      {props.composer && <div className="mx-auto w-full max-w-content-md px-md pb-md">{props.composer}</div>}
    </div>
  )
}
