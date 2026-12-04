import { z } from "zod"
import { IsoDate, IsoDateRange } from "../date.ts"
import { defineContract } from "../define.ts"

const Mark = z
  .object({
    date: IsoDate,
    tone: z.enum(["danger", "warning", "accent"]).default("accent").describe("danger: a gap; warning: a conflict; accent: anything else worth seeing"),
    label: z.string().min(1).max(60).describe("What the mark means, read by screen readers, such as Night uncovered"),
  })
  .strict()

/** Props shared by Calendar and DatePicker. */
export const CalendarProps = {
  mode: z.enum(["single", "range"]).default("single").describe("single picks one day; range picks a first and last day"),
  defaultValue: z.union([IsoDate, IsoDateRange]).optional().describe("A date in single mode, { start, end } in range mode"),
  minValue: IsoDate.optional().describe("Days before this cannot be picked"),
  maxValue: IsoDate.optional().describe("Days after this cannot be picked"),
  firstDayOfWeek: z.enum(["mon", "sun"]).default("mon"),
}

/** The value must match the mode: a date for single, a range for range. */
export const valueMatchesMode = (p: { mode: "single" | "range"; defaultValue?: string | { start: string; end: string } | undefined }) =>
  p.defaultValue === undefined || (p.mode === "single" ? typeof p.defaultValue === "string" : typeof p.defaultValue === "object")

export const CalendarContract = defineContract({
  id: "dna.calendar",
  name: "Calendar",
  layer: "molecule",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web"],
  intent: {
    purpose: "A month of days to pick one day or a range in, with previous and next month buttons and optional marks on days.",
    useWhen: ["picking a day where seeing the month helps, such as when an absence starts", "showing which days of a month need attention"],
    avoidWhen: [
      { case: "a date inside a form", use: "dna.date-picker" },
      { case: "shifts per person per day", use: "dna.roster-grid" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(60).describe("Names the calendar for screen readers; the month is added to it"),
      ...CalendarProps,
      marks: z.array(Mark).max(31).default([]).describe("Days with a dot under the number"),
      isDisabled: z.boolean().default(false),
    })
    .refine(valueMatchesMode, { message: "defaultValue must be a date in single mode and { start, end } in range mode", path: ["defaultValue"] }),
  events: { change: { description: "The user picked a day or finished a range", payload: "string (yyyy-mm-dd) or { start, end }" } },
  // The month's grid is structure: drawn for real, at its real size, while the marks wait.
  ghost: () => ({ kind: "box", width: { control: "md", times: 7 }, height: { control: "md", times: 7 }, radius: "md" }),
  a11y: {
    role: "application",
    accessibleName: "required",
    keyboard: {
      "Arrow keys": "move a day or a week",
      "Page Up/Page Down": "previous or next month",
      "Home/End": "start or end of the week",
      "Enter/Space": "pick the day (in range mode, the first press starts the range and the second ends it)",
    },
    notes: ["Each day reads its full date; a marked day adds its mark's label.", "React Aria gives the calendar its own role and announces the month as it changes."],
  },
  examples: [
    {
      name: "Marked days",
      props: {
        label: "Pick a day",
        defaultValue: "2026-12-09",
        marks: [
          { date: "2026-12-03", tone: "danger", label: "Night uncovered" },
          { date: "2026-12-04", tone: "warning", label: "Rest rule broken" },
          { date: "2026-12-15", label: "Training day" },
        ],
      },
    },
    { name: "Range", props: { label: "Absence", mode: "range", defaultValue: { start: "2026-12-03", end: "2026-12-05" } } },
    { name: "Bounded", props: { label: "Swap date", minValue: "2026-12-01", maxValue: "2026-12-31", defaultValue: "2026-12-20" } },
  ],
})
