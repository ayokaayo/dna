import { DatePickerContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import {
  Button as AriaButton,
  Calendar as AriaCalendar,
  DateInput,
  DatePicker as AriaDatePicker,
  DateRangePicker,
  DateSegment,
  Dialog,
  Group,
  Label,
  Popover,
  RangeCalendar,
  type DateValue,
} from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { FieldFoot } from "../lib/field-message.tsx"
import { CalendarMonth, toDate, toRange, type DateRangeValue } from "./Calendar.tsx"
import { ICONS } from "./Icon.tsx"

export type DatePickerProps = InputPropsOf<typeof DatePickerContract> & {
  /** Controlled value: a date in single mode, { start, end } in range mode, null for empty. */
  value?: string | DateRangeValue | null
  onChange?: (value: string | DateRangeValue | null) => void
}

const box = [
  "stroke-control motion-colors flex items-center gap-2xs h-control-md w-full min-w-none ps-sm pe-2xs rounded-md bg-bg-surface",
  "data-disabled:bg-bg-sunken",
].join(" ")
const segment = [
  "px-3xs rounded-sm outline-none tabular-nums text-fg-default",
  "data-placeholder:text-fg-subtle data-[type=literal]:px-none data-[type=literal]:text-fg-muted",
  "data-focused:bg-bg-accent data-focused:text-fg-on-accent data-disabled:text-fg-disabled",
].join(" ")
const openButton = [
  "motion-press focus-edge inline-flex items-center justify-center shrink-0 ms-auto size-control-sm rounded-sm border-none bg-transparent cursor-default",
  "text-fg-muted data-hovered:bg-bg-neutral data-hovered:text-fg-default data-pressed:bg-bg-neutral-hover data-disabled:text-fg-disabled",
].join(" ")
const popover = "motion-pop p-sm bg-bg-raised stroke border-border-default shadow-overlay outline-none"

const iso = (d: DateValue) => d.toString().slice(0, 10)

function Input({ slot }: { slot?: "start" | "end" }) {
  return (
    <DateInput {...defined({ slot })} className="flex font-text text-body-md">
      {(s) => <DateSegment segment={s} className={segment} />}
    </DateInput>
  )
}

function Shell({ label, children, invalid, disabled }: { label: string; children: ReactNode; invalid: boolean; disabled: boolean }) {
  const Glyph = ICONS.calendar
  return (
    <>
      <Label className="font-text text-label-md text-fg-default">{label}</Label>
      <Group className={box} isInvalid={invalid} isDisabled={disabled}>
        {children}
        <AriaButton className={openButton}>
          <Glyph aria-hidden className="size-icon-sm" size="1em" />
          <span className="sr-only">Open calendar</span>
        </AriaButton>
      </Group>
    </>
  )
}

/** A segmented date field with a calendar in a popover. Range mode holds a first and last day in one field. */
export function DatePicker(props: DatePickerProps) {
  const p = parseProps(DatePickerContract, props)
  const isInvalid = p.message?.tone === "error"
  const shared = {
    className: "flex flex-col gap-2xs min-w-none",
    isRequired: p.isRequired,
    isDisabled: p.isDisabled,
    isInvalid,
    firstDayOfWeek: p.firstDayOfWeek,
    "data-dna": "DatePicker",
    ...defined({ minValue: toDate(p.minValue), maxValue: toDate(p.maxValue) }),
  }
  const foot = <FieldFoot message={p.message} description={p.description} />
  if (p.mode === "range") {
    return (
      <DateRangePicker
        {...shared}
        {...defined({ defaultValue: typeof p.defaultValue === "object" ? toRange(p.defaultValue) : undefined })}
        {...(props.value !== undefined && { value: typeof props.value === "object" && props.value ? toRange(props.value) ?? null : null })}
        onChange={(r) => props.onChange?.(r ? { start: iso(r.start), end: iso(r.end) } : null)}
      >
        <Shell label={p.label} invalid={isInvalid} disabled={p.isDisabled}>
          <Input slot="start" />
          <span aria-hidden className="px-2xs text-fg-muted">–</span>
          <Input slot="end" />
        </Shell>
        {foot}
        <Popover offset={4} className={popover}>
          <Dialog className="outline-none">
            <RangeCalendar firstDayOfWeek={p.firstDayOfWeek} className="flex flex-col gap-xs">
              <CalendarMonth />
            </RangeCalendar>
          </Dialog>
        </Popover>
      </DateRangePicker>
    )
  }
  return (
    <AriaDatePicker
      {...shared}
      {...defined({ defaultValue: typeof p.defaultValue === "string" ? toDate(p.defaultValue) : undefined })}
      {...(props.value !== undefined && { value: typeof props.value === "string" ? toDate(props.value) ?? null : null })}
      onChange={(d) => props.onChange?.(d ? iso(d) : null)}
    >
      <Shell label={p.label} invalid={isInvalid} disabled={p.isDisabled}>
        <Input />
      </Shell>
      {foot}
      <Popover offset={4} className={popover}>
        <Dialog className="outline-none">
          <AriaCalendar firstDayOfWeek={p.firstDayOfWeek} className="calendar-single flex flex-col gap-xs">
            <CalendarMonth />
          </AriaCalendar>
        </Dialog>
      </Popover>
    </AriaDatePicker>
  )
}
