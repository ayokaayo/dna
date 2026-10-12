import { SelectContract, type InputPropsOf } from "@dna/contracts"
import {
  Button as AriaButton, Label, ListBox, ListBoxItem, Popover, Select as AriaSelect, SelectValue,
} from "react-aria-components"
import { CaretDown, Check } from "@phosphor-icons/react"
import { defined, parseProps } from "../lib/contract.ts"
import { tv } from "../lib/tv.ts"
import { StatusDot } from "./StatusDot.tsx"

export type SelectProps = InputPropsOf<typeof SelectContract> & { onChange?: (value: string) => void }

const trigger = tv({
  base: [
    "stroke-control motion-press inline-flex items-center gap-xs rounded-md bg-transparent cursor-default select-none",
    "font-text text-label-md text-fg-default data-pressed:bg-bg-neutral",
    "data-disabled:bg-bg-neutral data-disabled:border-transparent data-disabled:text-fg-disabled",
  ],
  variants: { size: { sm: "h-control-sm px-sm", md: "h-control-md px-sm" } },
})

const item = [
  "flex items-center gap-xs px-sm h-control-sm cursor-default outline-none",
  "font-text text-label-md text-fg-default",
  "data-hovered:bg-bg-neutral data-focused:bg-bg-neutral data-pressed:bg-bg-neutral-hover",
].join(" ")

export function Select(props: SelectProps) {
  const p = parseProps(SelectContract, props)
  const toned = p.options.some((o) => o.tone)
  return (
    <AriaSelect
      className="flex flex-col gap-2xs min-w-none"
      placeholder={p.placeholder}
      isDisabled={p.isDisabled}
      {...defined({ defaultValue: p.defaultValue })}
      onChange={(key) => key != null && props.onChange?.(String(key))}
      data-dna="Select"
    >
      <Label className={p.hideLabel ? "sr-only" : "font-text text-label-md text-fg-default"}>{p.label}</Label>
      <AriaButton className={trigger({ size: p.size })}>
        <SelectValue className="inline-flex items-center gap-xs min-w-none truncate data-placeholder:text-fg-subtle">
          {({ selectedItem, isPlaceholder, defaultChildren }) => {
            const option = isPlaceholder ? undefined : p.options.find((o) => o.value === (selectedItem as { id?: string })?.id)
            return option?.tone ? (
              <>
                <StatusDot tone={option.tone} label={option.label} />
                <span>{option.label}</span>
              </>
            ) : (
              defaultChildren
            )
          }}
        </SelectValue>
        <CaretDown aria-hidden className="size-icon-sm shrink-0 text-fg-muted" size="1em" />
      </AriaButton>
      <Popover
        offset={4}
        className="motion-pop min-w-(--trigger-width) bg-bg-raised border border-solid border-border-default shadow-overlay py-2xs outline-none"
      >
        <ListBox className="outline-none max-h-dialog-sm overflow-auto">
          {p.options.map((o) => (
            <ListBoxItem key={o.value} id={o.value} textValue={o.label} className={item}>
              {({ isSelected }) => (
                <>
                  {toned && (o.tone ? <StatusDot tone={o.tone} label={o.label} /> : <span className="size-xs shrink-0" />)}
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
