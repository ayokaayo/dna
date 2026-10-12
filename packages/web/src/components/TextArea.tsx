import { TextAreaContract, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { Group, Label, TextArea as AriaTextArea, TextField as AriaTextField } from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { FieldFoot } from "../lib/field-message.tsx"

export type TextAreaProps = InputPropsOf<typeof TextAreaContract> & { onChange?: (value: string) => void }

/** The same box as TextField, so a form's fields share one look and one set of states. */
const box = "stroke-control motion-colors flex w-full min-w-none rounded-md bg-bg-surface data-disabled:bg-bg-sunken"

const input = [
  "flex-1 min-w-none px-sm py-xs border-none bg-transparent outline-none resize-none",
  "font-text text-body-md text-fg-default placeholder:text-fg-subtle data-disabled:text-fg-disabled",
].join(" ")

export function TextArea(props: TextAreaProps) {
  const p = parseProps(TextAreaContract, props)
  const isInvalid = p.message?.tone === "error"
  const [length, setLength] = useState(p.defaultValue?.length ?? 0)
  return (
    <AriaTextField
      className="flex flex-col gap-2xs min-w-none"
      {...defined({ name: p.name, defaultValue: p.defaultValue, maxLength: p.maxLength })}
      onChange={(value) => {
        setLength(value.length)
        props.onChange?.(value)
      }}
      isRequired={p.isRequired}
      isDisabled={p.isDisabled}
      isReadOnly={p.isReadOnly}
      isInvalid={isInvalid}
      data-dna="TextArea"
    >
      <Label className="font-text text-label-md text-fg-default">{p.label}</Label>
      <Group className={box} isInvalid={isInvalid} isDisabled={p.isDisabled}>
        <AriaTextArea className={input} rows={p.rows} {...defined({ placeholder: p.placeholder })} />
      </Group>
      <FieldFoot
        message={p.message}
        description={p.description}
        aside={p.maxLength !== undefined && <span aria-hidden className="tabular-nums shrink-0 text-fg-muted">{`${length}/${p.maxLength}`}</span>}
      />
    </AriaTextField>
  )
}
