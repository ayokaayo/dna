import { RadioGroupContract, type InputPropsOf } from "@dna/contracts"
import { useId } from "react"
import { FieldError, Label, Radio, RadioGroup as AriaRadioGroup, Text as AriaText } from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { stateAttrs } from "./Checkbox.tsx"

export type RadioGroupProps = InputPropsOf<typeof RadioGroupContract> & { onChange?: (value: string) => void }

const help = "font-text text-body-sm text-fg-muted ps-[calc(var(--dna-size-icon-lg)+var(--dna-space-xs))]"

export function RadioGroup(props: RadioGroupProps) {
  const p = parseProps(RadioGroupContract, props)
  const id = useId()
  const isInvalid = p.errorMessage !== undefined
  return (
    <AriaRadioGroup
      className="flex flex-col gap-xs min-w-none"
      orientation={p.orientation}
      isRequired={p.isRequired}
      isDisabled={p.isDisabled}
      isInvalid={isInvalid}
      {...defined({ name: p.name, defaultValue: p.defaultValue, onChange: props.onChange })}
      data-dna="RadioGroup"
    >
      <Label className="font-text text-label-md text-fg-default">{p.label}</Label>
      {p.description && !isInvalid && (
        <AriaText slot="description" className="font-text text-body-sm text-fg-muted">
          {p.description}
        </AriaText>
      )}
      <div className={p.orientation === "horizontal" ? "flex flex-row flex-wrap gap-lg" : "flex flex-col gap-sm"}>
        {p.options.map((o) => (
          <div key={o.value} className="flex flex-col gap-2xs">
            <Radio
              value={o.value}
              isDisabled={o.isDisabled}
              className="inline-flex items-center gap-xs self-start cursor-default font-text text-label-md text-fg-default data-disabled:text-fg-disabled"
              {...defined({ "aria-describedby": o.description ? `${id}-${o.value}` : undefined })}
            >
              {(s) => (
                <>
                  {/* Round on purpose: the shape is how people tell a radio from a checkbox. */}
                  <span
                    className="check-control motion-colors inline-flex items-center justify-center shrink-0 size-icon-lg rounded-full"
                    {...stateAttrs({ ...s, isInvalid })}
                    data-checked={s.isSelected ? "" : undefined}
                  >
                    {s.isSelected && <span className="size-xs rounded-full bg-current" />}
                  </span>
                  {o.label}
                </>
              )}
            </Radio>
            {o.description && (
              <span id={`${id}-${o.value}`} className={help}>
                {o.description}
              </span>
            )}
          </div>
        ))}
      </div>
      <FieldError className="font-text text-body-sm text-fg-danger">{p.errorMessage}</FieldError>
    </AriaRadioGroup>
  )
}
