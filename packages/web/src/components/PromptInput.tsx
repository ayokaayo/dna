import { PromptInputContract, type InputPropsOf } from "@dna/contracts"
import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Group, TextArea as AriaTextArea, TextField as AriaTextField } from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { Button } from "./Button.tsx"
import { LineIcons } from "./Icon.tsx"

export type PromptInputProps = InputPropsOf<typeof PromptInputContract> & {
  /** Attachments added to the prompt, above the field. */
  attachments?: ReactNode
  /** A model Select, a Menu of tools, a toggle: at the start of the toolbar. */
  tools?: ReactNode
  onSubmit?: (text: string) => void
  onStop?: () => void
  onChange?: (text: string) => void
  onAttach?: () => void
}

/**
 * The composer. One box holds the field, which grows with its text up to maxRows, and a toolbar under it: tools
 * at the start, Attach and Send (Stop while the agent answers) at the end. The box takes focus as one stroke.
 */
export function PromptInput(props: PromptInputProps) {
  const p = parseProps(PromptInputContract, props)
  const [value, setValue] = useState(p.defaultValue ?? "")
  const field = useRef<HTMLTextAreaElement>(null)
  const empty = value.trim() === ""

  // Grow with the text; the max height (maxRows lines) makes it scroll after that.
  useLayoutEffect(() => {
    const el = field.current
    if (!el) return
    el.style.height = "auto"
    if (el.scrollHeight > 0) el.style.height = `${el.scrollHeight}px`
  }, [value])

  const change = (text: string) => {
    setValue(text)
    props.onChange?.(text)
  }
  const submit = () => {
    if (empty || p.isStreaming || p.isDisabled) return
    props.onSubmit?.(value.trim())
    change("")
  }

  return (
    <div className="flex flex-col gap-2xs min-w-none" data-dna="PromptInput">
      <AriaTextField
        aria-label={p.label}
        value={value}
        onChange={change}
        isDisabled={p.isDisabled}
        className="min-w-none"
        onKeyDown={(e) => {
          if (e.key === "Escape" && p.isStreaming) {
            props.onStop?.()
            return
          }
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return
          const mod = e.metaKey || e.ctrlKey
          if (mod || (p.submitOn === "enter" && !e.shiftKey)) {
            e.preventDefault()
            submit()
          }
        }}
      >
        <Group className="halo motion-colors flex flex-col gap-2xs min-w-none m-[calc(var(--dna-size-halo-gap)+var(--dna-border-width-default))] p-2xs rounded-md" isDisabled={p.isDisabled}>
          {props.attachments && (
            <EnclosedContext value>
              <div className="flex flex-wrap gap-xs min-w-none p-2xs">{props.attachments}</div>
            </EnclosedContext>
          )}
          <AriaTextArea
            ref={field}
            rows={1}
            {...defined({ placeholder: p.placeholder })}
            style={{ maxHeight: `calc(${p.maxRows} * var(--dna-text-body-md-line-height) * var(--dna-text-body-md-font-size) + 2 * var(--dna-space-xs))` }}
            className="block w-full min-w-none px-xs py-xs border-none bg-transparent outline-none resize-none overflow-y-auto font-text text-body-md text-fg-default placeholder:text-fg-subtle data-disabled:text-fg-disabled"
          />
          <EnclosedContext value>
            <div className="flex items-center gap-2xs min-w-none">
              {props.tools && <div className="flex items-center gap-2xs min-w-none">{props.tools}</div>}
              <span className="flex-1" />
              {p.allowAttachments && (
                <LineIcons>
                  <Button label="Attach files" iconStart="paperclip" hideLabel variant="tertiary" size="sm" isDisabled={p.isDisabled} onPress={() => props.onAttach?.()} />
                </LineIcons>
              )}
              {p.isStreaming ? (
                <Button label="Stop" iconStart="stop" hideLabel size="sm" isDisabled={p.isDisabled} onPress={() => props.onStop?.()} />
              ) : (
                <Button label="Send" iconStart="send" hideLabel variant="primary" size="sm" isDisabled={p.isDisabled || empty} onPress={submit} />
              )}
            </div>
          </EnclosedContext>
        </Group>
      </AriaTextField>
      {p.hint && <p className="font-text text-body-sm text-fg-muted text-center">{p.hint}</p>}
    </div>
  )
}
