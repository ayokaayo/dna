import { z } from "zod"
import { defineContract } from "../define.ts"
import { fieldGhost } from "../ghost.ts"
import { FieldMessage } from "../tokens.ts"
import { CalendarProps, valueMatchesMode } from "./calendar.contract.ts"

export const DatePickerContract = defineContract({
  id: "dna.date-picker",
  name: "DatePicker",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web"],
  intent: {
    purpose: "A labelled date field you type into segment by segment, with a button that opens a calendar. In range mode it holds a first and a last day.",
    useWhen: ["a date or a span of days in a form, such as when a sick leave starts and ends"],
    avoidWhen: [
      { case: "the month itself is the content", use: "dna.calendar" },
      { case: "a time of day", use: "dna.select" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(60).describe("Always required; it is the field's accessible name"),
      description: z.string().optional().describe("Help text under the field"),
      message: FieldMessage.optional(),
      ...CalendarProps,
      isRequired: z.boolean().default(false),
      isDisabled: z.boolean().default(false),
    })
    .refine(valueMatchesMode, { message: "defaultValue must be a date in single mode and { start, end } in range mode", path: ["defaultValue"] }),
  events: { change: { description: "The value changed", payload: "string (yyyy-mm-dd), { start, end }, or null when cleared" } },
  ghost: () => fieldGhost({ height: { control: "md" } }),
  a11y: {
    role: "group",
    accessibleName: "required",
    keyboard: {
      "Arrow Up/Down": "change the focused segment",
      "Arrow Left/Right": "move between segments",
      "Type digits": "fill the segment",
      "Alt+Arrow Down": "open the calendar",
    },
    notes: ["The calendar opens in a popover and returns focus to the button when it closes.", "Segments follow the locale's order (day first in Spain)."],
  },
  examples: [
    { name: "Single", props: { label: "Start date", defaultValue: "2026-12-03", description: "First day of the absence" } },
    { name: "Range", props: { label: "Sick leave", mode: "range", defaultValue: { start: "2026-12-03", end: "2026-12-05" }, isRequired: true } },
    { name: "Invalid", props: { label: "Training day", message: { tone: "error", text: "Pick a day in December" } } },
  ],
})
