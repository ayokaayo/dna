import { SwitchContract, type InputPropsOf } from "@dna/contracts"
import { useId } from "react"
import { Switch as AriaSwitch } from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { stateAttrs } from "./Checkbox.tsx"

export type SwitchProps = InputPropsOf<typeof SwitchContract> & { onChange?: (selected: boolean) => void }

export function Switch(props: SwitchProps) {
  const p = parseProps(SwitchContract, props)
  const id = useId()
  return (
    <div className="flex flex-col gap-2xs min-w-none" data-dna="Switch">
      <AriaSwitch
        className="relative inline-flex items-center gap-xs self-start cursor-default font-text text-label-md text-fg-default data-disabled:text-fg-disabled"
        defaultSelected={p.defaultSelected}
        isDisabled={p.isDisabled}
        {...defined({ name: p.name, value: p.value, onChange: props.onChange, "aria-describedby": p.description ? `${id}-d` : undefined })}
      >
        {(s) => (
          <>
            {/* Track: two thumbs wide. The thumb travels exactly one icon-lg. */}
            <span
              className="check-control switch-track motion-colors inline-flex items-center shrink-0 h-icon-lg w-[calc(var(--dna-size-icon-lg)*2)] p-3xs rounded-full"
              {...stateAttrs({ ...s, isInvalid: false })}
              data-checked={s.isSelected ? "" : undefined}
              data-tone="success"
            >
              <span
                className={`motion-slide size-icon-sm rounded-full bg-current ${s.isSelected ? "ms-[var(--dna-size-icon-lg)]" : "ms-none"}`}
              />
            </span>
            {p.label}
          </>
        )}
      </AriaSwitch>
      {p.description && (
        <span id={`${id}-d`} className="font-text text-body-sm text-fg-muted ps-[calc(var(--dna-size-icon-lg)*2+var(--dna-space-xs))]">
          {p.description}
        </span>
      )}
    </div>
  )
}
