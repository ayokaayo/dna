import { TextFieldContract, type InputPropsOf } from "@dna/contracts"
import { FieldError, Input, Label, Text as AriaText, TextField as AriaTextField } from "react-aria-components"
import { defined, useContractProps } from "../lib/contract.ts"

export type TextFieldProps = InputPropsOf<typeof TextFieldContract> & { onChange?: (value: string) => void }

const input = [
  "h-control-md w-full min-w-none px-sm rounded-md border border-border-strong bg-bg-surface",
  "font-text text-body-md text-fg-default placeholder:text-fg-subtle outline-none",
  "data-focused:outline-2 data-focused:outline-offset-2 data-focused:outline-border-focus",
  "data-invalid:border-border-danger data-disabled:text-fg-disabled data-disabled:bg-bg-sunken",
].join(" ")

export function TextField(props: TextFieldProps) {
  const p = useContractProps(TextFieldContract, props)
  const isInvalid = p.errorMessage !== undefined
  return (
    <AriaTextField
      className="flex flex-col gap-2xs min-w-none"
      type={p.type}
      {...defined({ name: p.name, defaultValue: p.defaultValue, onChange: props.onChange })}
      isRequired={p.isRequired}
      isDisabled={p.isDisabled}
      isReadOnly={p.isReadOnly}
      isInvalid={isInvalid}
      data-dna="TextField"
    >
      <Label className="font-text text-label-md text-fg-default">{p.label}</Label>
      <Input className={input} {...defined({ placeholder: p.placeholder })} />
      {p.description && !isInvalid && (
        <AriaText slot="description" className="font-text text-body-sm text-fg-muted">
          {p.description}
        </AriaText>
      )}
      <FieldError className="font-text text-body-sm text-fg-danger">{p.errorMessage}</FieldError>
    </AriaTextField>
  )
}
