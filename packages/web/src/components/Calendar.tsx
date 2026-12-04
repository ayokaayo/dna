import { CalendarContract, type InputPropsOf } from "@dna/contracts"
import { parseDate, type CalendarDate } from "@internationalized/date"
import {
  Button as AriaButton,
  Calendar as AriaCalendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  Heading,
  RangeCalendar,
  useLocale,
  type DateValue,
} from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { ICONS } from "./Icon.tsx"

export type DateRangeValue = { start: string; end: string }

export type CalendarProps = InputPropsOf<typeof CalendarContract> & {
  /** Controlled value: a date in single mode, { start, end } in range mode. */
  value?: string | DateRangeValue | null
  onChange?: (value: string | DateRangeValue) => void
}

type Mark = ReturnType<typeof CalendarContract.props.parse>["marks"][number]

const markFill = { danger: "bg-fg-danger", warning: "bg-fg-warning", accent: "bg-fg-default" } as const

const navButton = [
  "motion-press focus-edge inline-flex items-center justify-center size-control-sm rounded-sm border-none bg-transparent cursor-default",
  "text-fg-default data-hovered:bg-bg-neutral data-pressed:bg-bg-neutral-hover data-disabled:text-fg-disabled",
].join(" ")

/** The month header and grid, shared by Calendar and the DatePicker's popover. */
export function CalendarMonth({ marks = [] }: { marks?: Mark[] | undefined }) {
  const byDate = new Map(marks.map((m) => [m.date, m]))
  const Prev = ICONS["chevron-left"]
  const Next = ICONS["chevron-right"]
  return (
    <>
      <header className="flex items-center justify-between gap-xs">
        <AriaButton slot="previous" className={navButton}>
          <Prev aria-hidden className="size-icon-sm" size="1em" />
        </AriaButton>
        <Heading className="font-text text-label-md text-fg-default" />
        <AriaButton slot="next" className={navButton}>
          <Next aria-hidden className="size-icon-sm" size="1em" />
        </AriaButton>
      </header>
      <CalendarGrid className="calendar-grid">
        <CalendarGridHeader className="text-fg-muted">
          {(day) => <CalendarHeaderCell className="size-control-md p-none font-text text-label-sm text-fg-muted">{day}</CalendarHeaderCell>}
        </CalendarGridHeader>
        <CalendarGridBody className="text-fg-default">
          {(date) => {
            const mark = byDate.get(date.toString())
            return (
              <CalendarCell date={date} className="calendar-cell font-text text-label-md tabular-nums">
                {({ formattedDate, isOutsideMonth }) => (
                  <>
                    <span>{formattedDate}</span>
                    {mark && !isOutsideMonth && <span aria-hidden className={`calendar-mark ${markFill[mark.tone]}`} />}
                  </>
                )}
              </CalendarCell>
            )
          }}
        </CalendarGridBody>
      </CalendarGrid>
    </>
  )
}

/** A screen-reader list of the marked days: React Aria names each day itself, so marks are read here. */
function MarkList({ marks }: { marks: Mark[] }) {
  const { locale } = useLocale()
  if (marks.length === 0) return null
  const fmt = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" })
  return (
    <ul className="sr-only" aria-label="Marked days">
      {marks.map((m) => {
        const d = parseDate(m.date)
        return <li key={m.date}>{`${fmt.format(new Date(Date.UTC(d.year, d.month - 1, d.day)))}: ${m.label}`}</li>
      })}
    </ul>
  )
}

export const toDate = (s: string | undefined) => (s ? parseDate(s) : undefined)
export const toRange = (r: DateRangeValue | undefined) => (r ? { start: parseDate(r.start), end: parseDate(r.end) } : undefined)
const iso = (d: DateValue | CalendarDate) => d.toString().slice(0, 10)

/** A month to pick a day or a range in. React Aria does the keyboard, the month heading and the announcements. */
export function Calendar(props: CalendarProps) {
  const p = parseProps(CalendarContract, props)
  const shared = {
    "aria-label": p.label,
    "data-dna": "Calendar",
    className: "inline-flex flex-col gap-xs w-fit p-sm bg-bg-surface stroke border-border-default",
    firstDayOfWeek: p.firstDayOfWeek,
    isDisabled: p.isDisabled,
    ...defined({ minValue: toDate(p.minValue), maxValue: toDate(p.maxValue) }),
  }
  if (p.mode === "range") {
    const range = typeof p.defaultValue === "object" ? toRange(p.defaultValue) : undefined
    return (
      <>
        <RangeCalendar
          {...shared}
          {...defined({ defaultValue: range })}
          {...(props.value !== undefined && { value: typeof props.value === "object" && props.value ? toRange(props.value) ?? null : null })}
          onChange={(r) => r && props.onChange?.({ start: iso(r.start), end: iso(r.end) })}
        >
          <CalendarMonth marks={p.marks} />
        </RangeCalendar>
        <MarkList marks={p.marks} />
      </>
    )
  }
  return (
    <>
      <AriaCalendar
        {...shared}
        className={`${shared.className} calendar-single`}
        {...defined({ defaultValue: typeof p.defaultValue === "string" ? toDate(p.defaultValue) : undefined })}
        {...(props.value !== undefined && { value: typeof props.value === "string" ? toDate(props.value) ?? null : null })}
        onChange={(d) => props.onChange?.(iso(d))}
      >
        <CalendarMonth marks={p.marks} />
      </AriaCalendar>
      <MarkList marks={p.marks} />
    </>
  )
}
