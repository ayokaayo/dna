import { TextFieldContract, type InputPropsOf } from "@dna/contracts"
import {
  Button as AriaButton, FieldError, Group, Input, Label, Text as AriaText, TextField as AriaTextField,
} from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { ICONS } from "./Icon.tsx"

export type TextFieldProps = InputPropsOf<typeof TextFieldContract> & {
  onChange?: (value: string) => void
  onEndAction?: () => void
}

/** The visible box. It holds the input and any icons, so focus and error styling cover all of them. */
const box = [
  "motion-colors flex items-center gap-xs h-control-md w-full min-w-none px-sm rounded-md border border-border-strong bg-bg-surface",
  "data-focus-within:outline-2 data-focus-within:outline-offset-2 data-focus-within:outline-border-focus",
  "data-invalid:border-border-danger data-disabled:bg-bg-sunken",
].join(" ")

const input = [
  "flex-1 h-full min-w-none p-none border-none bg-transparent outline-none",
  "font-text text-body-md text-fg-default placeholder:text-fg-subtle data-disabled:text-fg-disabled",
].join(" ")

const endAction = [
  "motion-press inline-flex items-center justify-center shrink-0 size-control-sm -me-2xs p-none rounded-sm",
  "border-none bg-transparent outline-none cursor-default",
  "text-fg-muted data-hovered:bg-bg-neutral data-hovered:text-fg-default data-pressed:bg-bg-neutral-hover",
  "data-focus-visible:outline-2 data-focus-visible:outline-border-focus data-disabled:text-fg-disabled",
].join(" ")

export function TextField(props: TextFieldProps) {
  const p = parseProps(TextFieldContract, props)
  const isInvalid = p.errorMessage !== undefined
  const Start = p.iconStart ? ICONS[p.iconStart] : null
  const End = p.iconEnd ? ICONS[p.iconEnd] : null
  const Action = p.endAction ? ICONS[p.endAction.icon] : null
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
      <Group className={box} isInvalid={isInvalid} isDisabled={p.isDisabled}>
        {Start && <Start aria-hidden className="size-icon-sm shrink-0 text-fg-muted" size="1em" />}
        <Input className={input} {...defined({ placeholder: p.placeholder })} />
        {End && <End aria-hidden className="size-icon-sm shrink-0 text-fg-muted" size="1em" />}
        {Action && p.endAction && (
          <AriaButton
            className={endAction}
            aria-label={p.endAction.label}
            isDisabled={p.isDisabled}
            {...defined({ onPress: props.onEndAction })}
          >
            <Action aria-hidden className="size-icon-sm" size="1em" />
          </AriaButton>
        )}
      </Group>
      {p.description && !isInvalid && (
        <AriaText slot="description" className="font-text text-body-sm text-fg-muted">
          {p.description}
        </AriaText>
      )}
      <FieldError className="font-text text-body-sm text-fg-danger">{p.errorMessage}</FieldError>
    </AriaTextField>
  )
}
