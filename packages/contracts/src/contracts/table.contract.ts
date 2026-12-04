import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconName, Tone } from "../tokens.ts"

/** Cells are data, including rich records. A rich column requires the matching discriminant. */
export const TableCell = z.union([
  z.string().max(120),
  z.number(),
  z.object({ label: z.string().min(1).max(32), tone: Tone.default("neutral"), icon: IconName.optional().describe("Decorative icon before the badge text") }).strict(),
  z.object({ kind: z.literal("person"), label: z.string().trim().min(1).max(80), src: z.string().trim().min(1).optional(), description: z.string().trim().min(1).max(120).optional() }).strict(),
  z.object({ kind: z.literal("file"), label: z.string().trim().min(1).max(120), description: z.string().trim().min(1).max(120).optional(), src: z.string().trim().min(1).optional() }).strict(),
])
export type TableCellValue = z.output<typeof TableCell>

const Column = z
  .object({
    id: z.string().min(1).max(40),
    header: z.string().min(1).max(40),
    icon: IconName.optional().describe("Decorative icon before the header text, naming what the column holds"),
    kind: z.enum(["text", "number", "badge", "person", "file"]).default("text").describe("number sorts by value; badge draws a Badge; person/file require typed cells and sort by label"),
    isRowHeader: z.boolean().default(false).describe("The column that names each row for screen readers; the first column when none is marked"),
    allowsSorting: z.boolean().default(false),
    width: z.enum(["auto", "fill"]).default("auto").describe("fill takes the room left over; at most one column should fill"),
    isSecondary: z
      .boolean()
      .default(false)
      .describe("Hidden below the medium size class, so the table fits a phone without scrolling. Native lists every column under the row, so it shows them all"),
  })
  .strict()

const Row = z
  .object({
    id: z.string().min(1).max(40),
    cells: z.record(z.string(), TableCell).describe("Each column's value by column id; a missing value is an empty cell"),
    isDisabled: z.boolean().default(false),
  })
  .strict()

export const TableContract = defineContract({
  id: "dna.table",
  name: "Table",
  layer: "compound",
  status: "experimental",
  since: "0.4.0",
  platforms: ["web", "native"],
  intent: {
    purpose:
      "Rows of the same shape, compared by column: written as data (columns and rows), sortable by column and optionally selectable. On web a grid you move through with the arrow keys; on native, where columns do not fit, each row becomes a block that reads its cells as header and value.",
    useWhen: ["records compared across the same fields: invoices, members, deploys", "a list the user sorts or selects several of"],
    avoidWhen: [
      { case: "items with one or two lines each", use: "dna.list" },
      { case: "a few objects with actions and content", use: "dna.card in a dna.grid" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(60).describe("Names the table for screen readers"),
      columns: z.array(Column).min(1).max(8),
      rows: z.array(Row).max(500),
      defaultSort: z.object({ column: z.string(), direction: z.enum(["ascending", "descending"]).default("ascending") }).strict().optional(),
      selectionMode: z.enum(["none", "single", "multiple"]).default("none"),
      density: z.enum(["compact", "regular"]).default("regular").describe("Row height: compact is control md, regular is control lg"),
      lines: z.enum(["rows", "grid", "none"]).default("rows").describe("rows draws a line between rows; grid adds one between columns"),
      boxed: z.boolean().default(true).describe("Draws the table in a box; false lays it flush on the page"),
      emptyLabel: z.string().min(1).max(80).default("Nothing to show").describe("Shown in place of rows when there are none"),
    })
    .refine((p) => new Set(p.columns.map((c) => c.id)).size === p.columns.length, { message: "Column ids must be unique", path: ["columns"] })
    .refine((p) => new Set(p.rows.map((r) => r.id)).size === p.rows.length, { message: "Row ids must be unique", path: ["rows"] })
    .refine((p) => p.columns.filter((c) => c.isRowHeader).length <= 1, { message: "Mark at most one column as the row header", path: ["columns"] })
    .refine((p) => !(p.columns.find((c) => c.isRowHeader) ?? p.columns[0])!.isSecondary, { message: "The row header names each row, so it can't be secondary", path: ["columns"] })
    .refine((p) => !p.defaultSort || p.columns.some((c) => c.id === p.defaultSort!.column && c.allowsSorting), {
      message: "defaultSort must name a column that allowsSorting",
      path: ["defaultSort"],
    })
    .refine((p) => p.rows.every((r) => Object.keys(r.cells).every((k) => p.columns.some((c) => c.id === k))), {
      message: "Every cell must belong to a column",
      path: ["rows"],
    })
    .superRefine((p, ctx) => {
      p.rows.forEach((r, index) => p.columns.forEach(c => {
        const value = r.cells[c.id]
        if (value === undefined) return
        const richKind = typeof value === "object" && "kind" in value ? value.kind : undefined
        if ((c.kind === "person" || c.kind === "file" || richKind) && richKind !== c.kind) {
          ctx.addIssue({ code: "custom", path: ["rows", index, "cells", c.id], message: `Column ${c.id} requires ${c.kind} cells` })
        }
      }))
    }),
  events: {
    sortChange: { description: "The user sorted by a column", payload: "{ column: string, direction: 'ascending' | 'descending' }" },
    selectionChange: { description: "The selected rows changed", payload: "string[] (row ids)" },
    rowAction: { description: "The user opened a row (Enter or a press when nothing is selected)", payload: "string (the row id)" },
  },
  // The header is known before the data, so a loading table keeps its box; its rows are bars at a generic width.
  ghost: (p) => ({
    kind: "column",
    gap: "md",
    panel: true,
    children: Array.from({ length: Math.min(Math.max(p.rows.length, 3), 5) }, () => ({ kind: "text", style: "body.sm", width: "full" }) as const),
  }),
  a11y: {
    role: "grid",
    accessibleName: "required",
    notes: [
      "On web, arrow keys move between cells, Enter opens a row, and Space selects it. Sortable headers say their sort direction.",
      "On native each row is one element that reads its cells as header and value, in column order.",
    ],
  },
  examples: [
    {
      name: "Files with owners",
      props: {
        label: "Project files",
        columns: [{ id: "file", header: "File", kind: "file", width: "fill", allowsSorting: true }, { id: "owner", header: "Owner", kind: "person" }],
        rows: [{ id: "guide", cells: { file: { kind: "file", label: "Brand guidelines.pdf", description: "PDF · 2 MB" }, owner: { kind: "person", label: "Vinna Garciano", description: "Designer" } } }],
      },
    },
    {
      name: "Staff with column icons",
      props: {
        label: "Nurses",
        columns: [
          { id: "name", header: "Nurse", icon: "user", kind: "person", isRowHeader: true, allowsSorting: true },
          { id: "role", header: "Role", icon: "graduation-cap", kind: "badge" },
          { id: "years", header: "Experience", icon: "briefcase", kind: "number", allowsSorting: true },
          { id: "pattern", header: "Shifts", icon: "clock", kind: "badge" },
        ],
        rows: [
          { id: "n01", cells: { name: { kind: "person", label: "Maite Etxeberria Goñi" }, role: { label: "Senior" }, years: 14, pattern: { label: "Rotating", icon: "sun" } } },
          { id: "n29", cells: { name: { kind: "person", label: "Jasmine Dela Cruz" }, role: { label: "New graduate", tone: "info" }, years: 1, pattern: { label: "Nights", icon: "moon" } } },
        ],
      },
    },
    {
      name: "Invoices",
      props: {
        label: "Invoices",
        columns: [
          { id: "number", header: "Invoice", isRowHeader: true, allowsSorting: true },
          { id: "client", header: "Client", width: "fill", allowsSorting: true },
          { id: "status", header: "Status", kind: "badge" },
          { id: "amount", header: "Amount", kind: "number", allowsSorting: true },
        ],
        rows: [
          { id: "1042", cells: { number: "INV-1042", client: "kaayo", status: { label: "Paid", tone: "success" }, amount: 1280 } },
          { id: "1043", cells: { number: "INV-1043", client: "Contoso", status: { label: "Overdue", tone: "danger" }, amount: 640.5 } },
          { id: "1044", cells: { number: "INV-1044", client: "Fabrikam", status: { label: "Draft" }, amount: 3920 } },
          { id: "1045", cells: { number: "INV-1045", client: "Tailspin", status: { label: "Sent", tone: "info" }, amount: 215 } },
        ],
        defaultSort: { column: "number", direction: "ascending" },
      },
    },
    {
      name: "Selectable, compact grid",
      description: "Select rows with the box or Space; lines between columns too.",
      props: {
        label: "Team members",
        selectionMode: "multiple",
        density: "compact",
        lines: "grid",
        columns: [
          { id: "name", header: "Name", width: "fill", allowsSorting: true },
          { id: "role", header: "Role" },
          { id: "seats", header: "Seats", kind: "number", allowsSorting: true },
        ],
        rows: [
          { id: "vinna", cells: { name: "Vinna Garciano", role: "Admin", seats: 4 } },
          { id: "rui", cells: { name: "Catalin Sendresc", role: "Editor", seats: 2 } },
          { id: "ines", cells: { name: "Ushabel Areopagita", role: "Viewer", seats: 1 }, isDisabled: true },
        ],
      },
    },
    {
      name: "Empty",
      props: {
        label: "Deploys",
        columns: [
          { id: "env", header: "Environment" },
          { id: "when", header: "When" },
        ],
        rows: [],
        emptyLabel: "No deploys yet",
      },
    },
  ],
})
