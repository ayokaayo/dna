import { z } from "zod"
import { IsoDate } from "../date.ts"
import { defineContract } from "../define.ts"

/** How a shift code draws. Day shifts sit on the surface, nights are solid, off is quiet, leave is hatched, training is outlined. */
export const SHIFT_KINDS = ["day", "night", "off", "leave", "training"] as const
export const ShiftKind = z.enum(SHIFT_KINDS).describe("How the code draws: day, night, off, leave or training")

/** What re-planning needs to see on a cell. Each has its own shape, so colour never carries it alone. */
export const CELL_STATES = ["gap", "conflict", "changed"] as const
export const CellState = z
  .enum(CELL_STATES)
  .describe("gap: nobody covers it (dashed danger edge). conflict: breaks a rule (warning corner). changed: moved in this re-plan (a dot)")

export const RosterCell = z
  .object({
    code: z.string().min(1).max(3).describe("The shift code shown in the cell, such as M, T or N"),
    kind: ShiftKind.default("day"),
    state: CellState.optional(),
    note: z.string().min(1).max(120).optional().describe("Read after the cell, such as the rule a conflict breaks"),
  })
  .strict()
export type RosterCellValue = z.output<typeof RosterCell>

const RosterRow = z
  .object({
    id: z.string().min(1).max(40),
    name: z.string().min(1).max(40).describe("The person, shown in the sticky first column"),
    detail: z.string().min(1).max(24).optional().describe("A short second line, such as a role or contract hours"),
    cells: z.array(RosterCell.nullable()).max(31).describe("One entry per day from startDate; null or a missing entry is an empty cell"),
  })
  .strict()

const CoverageRow = z
  .object({
    id: z.string().min(1).max(40),
    label: z.string().min(1).max(24).describe("What is counted, such as Morning"),
    required: z.array(z.number().int().min(0)).max(31).describe("People needed, per day"),
    assigned: z.array(z.number().int().min(0)).max(31).describe("People scheduled, per day; fewer than required marks a gap"),
  })
  .strict()

const LegendItem = z.object({ code: z.string().min(1).max(3), label: z.string().min(1).max(24), kind: ShiftKind.default("day") }).strict()

/** A nine-day rotation for the full-month example. */
const ROTATION = ["M", "M", "T", "T", "N", "N", "L", "L", "L"]

export const RosterGridContract = defineContract({
  id: "dna.roster-grid",
  name: "RosterGrid",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web"],
  intent: {
    purpose:
      "A month of shifts: people as rows, days as columns, a shift code in each cell. Shows gaps, rule conflicts and what a re-plan changed, with the header row and name column fixed while it scrolls, and optional coverage counts under the grid. You move through it cell by cell with the arrow keys and select cells to act on.",
    useWhen: ["a staff roster or rota over days or weeks", "showing the impact of a change across a schedule"],
    avoidWhen: [
      { case: "records compared by field", use: "dna.table" },
      { case: "picking one date", use: "dna.calendar" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(60).describe("Names the grid for screen readers"),
      startDate: IsoDate.describe("The first column's day"),
      days: z.number().int().min(1).max(31).describe("How many day columns, from startDate"),
      rowHeader: z.string().min(1).max(24).default("Name").describe("The name column's heading"),
      rows: z.array(RosterRow).max(80),
      coverage: z.array(CoverageRow).max(4).default([]).describe("Counts under the grid, one row per shift; a day short of people is marked"),
      legend: z.array(LegendItem).max(8).default([]).describe("The codes explained under the grid; the states in use are added after them"),
      today: IsoDate.optional().describe("Marks this day's column"),
      selectionMode: z.enum(["none", "single", "multiple"]).default("single"),
    })
    .refine((p) => new Set(p.rows.map((r) => r.id)).size === p.rows.length, { message: "Row ids must be unique", path: ["rows"] })
    .refine((p) => p.rows.every((r) => r.cells.length <= p.days), { message: "A row has more cells than days", path: ["rows"] })
    .refine((p) => p.coverage.every((c) => c.required.length <= p.days && c.assigned.length <= p.days), {
      message: "A coverage row has more counts than days",
      path: ["coverage"],
    }),
  events: {
    selectionChange: { description: "The selected cells changed", payload: "Array<{ rowId: string, date: string }>" },
    cellAction: { description: "The user opened a cell (Enter or a double press)", payload: "{ rowId: string, date: string }" },
  },
  // The axes are known before the data; a loading roster is its box with a bar per row.
  ghost: (p) => ({
    kind: "column",
    gap: "md",
    panel: true,
    children: Array.from({ length: Math.min(Math.max(p.rows.length, 3), 6) }, () => ({ kind: "text", style: "body.sm", width: "full" }) as const),
  }),
  a11y: {
    role: "grid",
    accessibleName: "required",
    keyboard: {
      "Arrow keys": "move one cell",
      "Home/End": "first or last day of the row",
      "Ctrl+Home/Ctrl+End": "first or last cell of the grid",
      "Page Up/Page Down": "a week back or forward",
      Space: "select the cell (add or remove it when several can be selected)",
      Enter: "open the cell",
    },
    notes: [
      "One tab stop: the grid remembers the last cell it was on.",
      "Each cell reads its code, kind and state, then its note; screen readers add the row's name and the column's day from the headers.",
      "Coverage rows read 'assigned of required' and how many are short.",
    ],
  },
  examples: [
    {
      name: "Two weeks, re-planned",
      description: "A sick leave on day 3 left a night gap; one move is marked as changed and one breaks a rest rule.",
      props: {
        label: "Ward 4B roster",
        startDate: "2026-12-01",
        days: 14,
        rowHeader: "Nurse",
        today: "2026-12-03",
        rows: [
          { id: "ana", name: "Ana Costa", detail: "RN · 37.5h", cells: week(["M", "M", "T", "T", "L", "L", "N"], 2) },
          {
            id: "jordi",
            name: "Jordi Puig",
            detail: "RN · 37.5h",
            cells: [
              c("T"), c("T"), { code: "B", kind: "leave", note: "Sick leave" }, { code: "B", kind: "leave" }, { code: "B", kind: "leave" }, c("L"), c("L"),
              ...week(["M", "M", "M", "T", "T", "L", "L"], 1),
            ],
          },
          {
            id: "marta",
            name: "Marta Vidal",
            detail: "RN · 30h",
            cells: [
              c("N"), c("N"), { code: "N", kind: "night", state: "changed", note: "Moved from day 5" }, c("L"), c("L"), c("M"), c("M"),
              ...week(["F", "M", "T", "T", "L", "N", "N"], 1),
            ],
          },
          {
            id: "pau",
            name: "Pau Serra",
            detail: "TCAI · 37.5h",
            cells: [
              c("M"), c("M"), c("N"), { code: "M", state: "conflict", note: "Less than 12 hours' rest after a night" }, c("T"), c("L"), c("L"),
              ...week(["T", "T", "L", "M", "M", "N", "N"], 1),
            ],
          },
          { id: "laia", name: "Laia Font", detail: "RN · 37.5h", cells: [c("L"), c("L"), { code: "N", kind: "night", state: "gap", note: "Uncovered: Jordi Puig on sick leave" }, ...week(["T", "T", "M", "M", "L", "L", "T"], 2).slice(0, 11)] },
        ],
        coverage: [
          { id: "m", label: "Morning", required: Array(14).fill(2), assigned: [2, 2, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2] },
          { id: "n", label: "Night", required: Array(14).fill(1), assigned: [1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
        ],
        legend: [
          { code: "M", label: "Morning" },
          { code: "T", label: "Afternoon" },
          { code: "N", label: "Night", kind: "night" },
          { code: "L", label: "Off", kind: "off" },
          { code: "B", label: "Leave", kind: "leave" },
          { code: "F", label: "Training", kind: "training" },
        ],
      },
    },
    {
      name: "Full month",
      description: "32 people over 31 days, the size a ward plans at.",
      props: {
        label: "December roster",
        startDate: "2026-12-01",
        days: 31,
        rowHeader: "Nurse",
        selectionMode: "multiple",
        rows: Array.from({ length: 32 }, (_, i) => ({
          id: `n${i + 1}`,
          name: `Nurse ${String(i + 1).padStart(2, "0")}`,
          cells: Array.from({ length: 31 }, (_, d) => c(ROTATION[(d + i * 3) % ROTATION.length]!)),
        })),
      },
    },
    {
      name: "Read only",
      props: {
        label: "Published roster",
        startDate: "2026-12-07",
        days: 7,
        selectionMode: "none",
        rows: [
          { id: "a", name: "Ana Costa", cells: week(["M", "M", "T", "T", "L", "L", "N"], 1) },
          { id: "b", name: "Jordi Puig", cells: week(["N", "N", "L", "L", "M", "M", "T"], 1) },
        ],
      },
    },
  ],
})

/** The example codes: M morning, T afternoon (tarda), N night, L off (lliure), B leave (baixa), F training (formació). */
function c(code: string): z.input<typeof RosterCell> {
  const kind = code === "N" ? "night" : code === "L" ? "off" : code === "B" ? "leave" : code === "F" ? "training" : "day"
  return { code, kind }
}
function week(codes: string[], times: number) {
  return Array.from({ length: times }, () => codes.map(c)).flat()
}
