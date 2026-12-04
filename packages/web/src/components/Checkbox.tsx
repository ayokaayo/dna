import { CheckboxContract, type InputPropsOf } from "@dna/contracts"
import { useId } from "react"
import { Checkbox as AriaCheckbox } from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { ICONS } from "./Icon.tsx"
import { MessageBody, messageLine } from "../lib/field-message.tsx"

export type CheckboxProps = InputPropsOf<typeof CheckboxContract> & { onChange?: (selected: boolean) => void }

/** Turns React Aria's state flags into the data attributes check-control reads. */
export function stateAttrs(s: {
  isHovered: boolean
  isPressed: boolean
  isFocusVisible: boolean
  isInvalid: boolean
  isDisabled: boolean
}) {
  const on = (v: boolean) => (v ? "" : undefined)
  return {
    "data-hovered": on(s.isHovered),
    "data-pressed": on(s.isPressed),
    "data-focus-visible": on(s.isFocusVisible),
    "data-invalid": on(s.isInvalid),
    "data-disabled": on(s.isDisabled),
  }
}

/** Lines text under the label, past the box. */
const indent = "ps-[calc(var(--dna-size-icon-lg)+var(--dna-space-xs))]"

export function Checkbox(props: CheckboxProps) {
  const p = parseProps(CheckboxContract, props)
  const id = useId()
  const isInvalid = p.message?.tone === "error"
  const describedBy = [p.description && !p.message && `${id}-d`, p.message && `${id}-e`].filter(Boolean).join(" ")
  return (
    <div className="flex flex-col gap-2xs min-w-none" data-dna="Checkbox">
      <AriaCheckbox
        className="relative inline-flex items-center gap-xs self-start cursor-default font-text text-label-md text-fg-default data-disabled:text-fg-disabled"
        defaultSelected={p.defaultSelected}
        isIndeterminate={p.isIndeterminate}
        isRequired={p.isRequired}
        isDisabled={p.isDisabled}
        isInvalid={isInvalid}
        {...defined({ name: p.name, value: p.value, onChange: props.onChange, "aria-describedby": describedBy || undefined })}
      >
        {(s) => {
          const Mark = s.isIndeterminate ? ICONS.minus : s.isSelected ? ICONS.check : null
          return (
            <>
              <span
                className="check-control motion-colors inline-flex items-center justify-center shrink-0 size-icon-lg rounded-sm"
                {...stateAttrs(s)}
                data-checked={s.isSelected || s.isIndeterminate ? "" : undefined}
                data-tone="success"
              >
                {Mark && <Mark aria-hidden weight="bold" className="size-icon-sm" size="1em" />}
              </span>
              {p.label}
            </>
          )
        }}
      </AriaCheckbox>
      {p.description && !p.message && (
        <span id={`${id}-d`} className={`font-text text-body-sm text-fg-muted ${indent}`}>{p.description}</span>
      )}
      {p.message && (
        <span id={`${id}-e`} className={`${messageLine(p.message.tone)} ${indent}`}>
          <MessageBody message={p.message} />
        </span>
      )}
    </div>
  )
}
