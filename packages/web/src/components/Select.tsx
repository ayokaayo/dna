import { SelectContract, type InputPropsOf } from "@dna/contracts"
import {
  Button as AriaButton, FieldError, Label, ListBox, ListBoxItem, Popover, Select as AriaSelect, SelectValue,
  Text as AriaText,
} from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { tv } from "../lib/tv.ts"
import { ICONS } from "./Icon.tsx"
import { toneMark } from "../lib/tone.ts"

export type SelectProps = InputPropsOf<typeof SelectContract> & { onChange?: (value: string) => void }

/** The same box as TextField, so a Select sits in a form like any other field. A hidden-label chip hugs its value. */
const trigger = tv({
  base: [
    "stroke-control motion-colors flex items-center gap-xs px-sm rounded-md bg-bg-surface cursor-default select-none text-start",
    "font-text text-body-md text-fg-default",
    "data-disabled:bg-bg-sunken data-disabled:text-fg-disabled",
  ],
  variants: {
    size: { sm: "h-control-sm text-label-md", md: "h-control-md" },
    chip: { true: "self-start", false: "w-full" },
  },
})

const item = [
  "flex items-center gap-xs px-sm h-control-sm cursor-default outline-none",
  "font-text text-label-md text-fg-default",
  // neutral-hover, not neutral: in dark themes bg.neutral equals bg.raised, so a plain neutral highlight vanishes in the list.
  "data-hovered:bg-bg-neutral-hover data-focused:bg-bg-neutral-hover",
].join(" ")

export function Select(props: SelectProps) {
  const p = parseProps(SelectContract, props)
  const isInvalid = p.errorMessage !== undefined
  const toned = p.options.some((o) => o.tone)
  const Chevron = ICONS["chevron-down"]
  const Check = ICONS.check
  return (
    <AriaSelect
      className="flex flex-col gap-2xs min-w-none"
      placeholder={p.placeholder}
      isRequired={p.isRequired}
      isDisabled={p.isDisabled}
      isInvalid={isInvalid}
      {...defined({ name: p.name, defaultSelectedKey: p.defaultValue })}
      onSelectionChange={(key) => key != null && props.onChange?.(String(key))}
      data-dna="Select"
    >
      <Label className={p.hideLabel ? "sr-only" : "font-text text-label-md text-fg-default"}>{p.label}</Label>
      <AriaButton
        className={trigger({ size: p.size, chip: p.hideLabel })}
        {...(isInvalid && { "data-invalid": "" })}
      >
        <SelectValue className={`${p.hideLabel ? "" : "flex-1 "}inline-flex items-center gap-xs min-w-none truncate data-placeholder:text-fg-subtle`}>
          {({ selectedItem, isPlaceholder, defaultChildren }) => {
            const option = isPlaceholder ? undefined : p.options.find((o) => o.value === (selectedItem as { id?: string } | null)?.id)
            return option?.tone ? (
              <>
                <Dot tone={option.tone} />
                <span>{option.label}</span>
              </>
            ) : (
              defaultChildren
            )
          }}
        </SelectValue>
        <Chevron aria-hidden className="size-icon-sm shrink-0 text-fg-muted" size="1em" />
      </AriaButton>
      {p.description && !isInvalid && (
        <AriaText slot="description" className="font-text text-body-sm text-fg-muted">
          {p.description}
        </AriaText>
      )}
      <FieldError className="font-text text-body-sm text-fg-danger">{p.errorMessage}</FieldError>
      <Popover
        offset={4}
        className="motion-pop min-w-(--trigger-width) bg-bg-raised border border-solid border-border-default shadow-overlay py-2xs outline-none"
      >
        <ListBox className="outline-none max-h-dialog-sm overflow-auto">
          {p.options.map((o) => (
            <ListBoxItem key={o.value} id={o.value} textValue={o.label} className={item}>
              {({ isSelected }) => (
                <>
                  {toned && (o.tone ? <Dot tone={o.tone} /> : <span className="size-xs shrink-0" />)}
                  <span className="flex-1 truncate">{o.label}</span>
                  <Check aria-hidden className={`size-icon-sm shrink-0 ${isSelected ? "" : "invisible"}`} size="1em" />
                </>
              )}
            </ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </AriaSelect>
  )
}

/** The tone dot is decorative here: the option's label carries the meaning, so it is hidden from screen readers. */
function Dot({ tone }: { tone: keyof typeof toneMark }) {
  return <span aria-hidden className={`inline-block shrink-0 size-xs rounded-full ${toneMark[tone]}`} />
}
