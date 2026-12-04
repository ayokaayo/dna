import { TableContract, type InputPropsOf, type TableCellValue } from "@dna/contracts"
import { useMemo, useState } from "react"
import {
  Cell,
  Checkbox as AriaCheckbox,
  Column,
  Row,
  Table as AriaTable,
  TableBody,
  TableHeader,
  type Selection,
  type SortDescriptor,
} from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { stateAttrs } from "./Checkbox.tsx"
import { Badge } from "./Badge.tsx"
import { RichCell } from "./RichCell.tsx"
import { ICONS } from "./Icon.tsx"

export type TableProps = InputPropsOf<typeof TableContract> & {
  onSortChange?: (sort: { column: string; direction: "ascending" | "descending" }) => void
  onSelectionChange?: (ids: string[]) => void
  onRowAction?: (id: string) => void
}

type Parsed = ReturnType<typeof TableContract.props.parse>
type Col = Parsed["columns"][number]

const sortKey = (v: TableCellValue | undefined): string | number => (v === undefined ? "" : typeof v === "object" ? v.label : v)

function compare(a: TableCellValue | undefined, b: TableCellValue | undefined): number {
  const x = sortKey(a)
  const y = sortKey(b)
  if (typeof x === "number" && typeof y === "number") return x - y
  return String(x).localeCompare(String(y), undefined, { numeric: true })
}

function CellValue({ value, kind }: { value: TableCellValue | undefined; kind: Col["kind"] }) {
  if (value === undefined) return null
  if (typeof value === "object") return "kind" in value ? <RichCell value={value} /> : <Badge label={value.label} tone={value.tone} {...(value.icon ? { iconStart: value.icon } : {})} />
  if (typeof value === "number" && kind === "number") return <>{value.toLocaleString(undefined, { maximumFractionDigits: 2 })}</>
  return <>{value}</>
}

/** The selection box: the same check-control as Checkbox. React Aria adds the row header to its name, so a row's box reads "Select" and the row. */
function SelectBox({ label }: { label: string }) {
  return (
    <AriaCheckbox slot="selection" aria-label={label} className="relative flex items-center cursor-default">
      {(s) => {
        const Mark = s.isIndeterminate ? ICONS.minus : s.isSelected ? ICONS.check : null
        return (
          <span
            className="check-control motion-colors inline-flex items-center justify-center shrink-0 size-icon-lg rounded-sm"
            {...stateAttrs(s)}
            data-checked={s.isSelected || s.isIndeterminate ? "" : undefined}
          >
            {Mark && <Mark aria-hidden weight="bold" className="size-icon-sm" size="1em" />}
          </span>
        )
      }}
    </AriaCheckbox>
  )
}

const pad = "px-md"
const align = (c: Col) => (c.kind === "number" ? "text-end tabular-nums" : "text-start")
const width = (c: Col) => (c.width === "fill" ? "w-full" : c.kind === "person" || c.kind === "file" ? "whitespace-normal" : "w-px whitespace-nowrap")

/**
 * Rows compared by column, from data. Sorting happens here, by value (numbers
 * as numbers, badges by label); selection and keyboard movement come from React Aria.
 */
export function Table(props: TableProps) {
  const p = parseProps(TableContract, props)
  const headerId = (p.columns.find((c) => c.isRowHeader) ?? p.columns[0]!).id
  const [sort, setSort] = useState<SortDescriptor | undefined>(
    p.defaultSort && { column: p.defaultSort.column, direction: p.defaultSort.direction },
  )
  const rows = useMemo(() => {
    if (!sort) return p.rows
    const by = String(sort.column)
    const sorted = [...p.rows].sort((a, b) => compare(a.cells[by], b.cells[by]))
    return sort.direction === "descending" ? sorted.reverse() : sorted
  }, [p.rows, sort])
  const selecting = p.selectionMode !== "none"
  const interactive = selecting || props.onRowAction !== undefined
  const rowHeight = p.density === "compact" ? "h-control-md" : "h-control-lg"
  const rowLine = p.lines === "none" ? "" : "table-row-line"
  const colLine = p.lines === "grid" ? "table-col-line" : ""
  const box = p.boxed ? "bg-bg-surface stroke border-border-default rounded-md" : ""
  return (
    <div className={`table-frame min-w-none overflow-x-auto ${box}`} data-dna="Table">
      <EnclosedContext value>
        <AriaTable
          aria-label={p.label}
          selectionMode={p.selectionMode}
          {...(selecting && { selectionBehavior: "toggle" as const })}
          disabledKeys={p.rows.filter((r) => r.isDisabled).map((r) => r.id)}
          {...(sort && { sortDescriptor: sort })}
          onSortChange={(d) => {
            setSort(d)
            props.onSortChange?.({ column: String(d.column), direction: d.direction })
          }}
          {...defined({
            onSelectionChange: props.onSelectionChange
              ? (keys: Selection) => props.onSelectionChange!(keys === "all" ? p.rows.filter((r) => !r.isDisabled).map((r) => r.id) : [...keys].map(String))
              : undefined,
            onRowAction: props.onRowAction ? (key: string | number) => props.onRowAction!(String(key)) : undefined,
          })}
          className="w-full border-collapse font-text text-body-sm text-fg-default"
        >
          <TableHeader className="table-head">
            {selecting && (
              <Column className={`${pad} w-px`}>
                {p.selectionMode === "multiple" ? <SelectBox label="Select all" /> : <span className="sr-only">Select</span>}
              </Column>
            )}
            {p.columns.map((c) => (
              <Column
                key={c.id}
                id={c.id}
                isRowHeader={c.id === headerId}
                allowsSorting={c.allowsSorting}
                className={`table-header ${pad} h-control-md font-text text-label-sm text-fg-muted ${align(c)} ${width(c)} ${colLine} ${c.isSecondary ? "table-secondary" : ""}`}
              >
                {({ sortDirection }) => {
                  // The arrow shows the sort; on a sortable column that is not sorted it appears on hover, pointing up.
                  const Arrow = sortDirection === "descending" ? ICONS["arrow-down"] : ICONS["arrow-up"]
                  return (
                    <span className={`inline-flex items-center gap-2xs align-middle ${c.kind === "number" ? "flex-row-reverse" : ""}`}>
                      {c.icon && (() => {
                        const Glyph = ICONS[c.icon]
                        return <Glyph aria-hidden className="size-icon-sm shrink-0" size="1em" />
                      })()}
                      {c.header}
                      {c.allowsSorting && (
                        <Arrow aria-hidden className={`size-icon-sm shrink-0 ${sortDirection ? "text-fg-default" : "table-sort-hint text-fg-subtle"}`} size="1em" />
                      )}
                    </span>
                  )
                }}
              </Column>
            ))}
          </TableHeader>
          <TableBody
            className="table-body"
            renderEmptyState={() => <span className="block px-md py-lg text-center font-text text-body-sm text-fg-muted">{p.emptyLabel}</span>}
          >
            {rows.map((r) => (
              <Row key={r.id} id={r.id} className={`table-row ${rowLine} ${interactive ? "cursor-default" : ""} motion-colors`} data-interactive={interactive ? "" : undefined}>
                {selecting && (
                  <Cell className={`${pad} ${rowHeight}`}>
                    <SelectBox label="Select" />
                  </Cell>
                )}
                {p.columns.map((c) => (
                  <Cell key={c.id} className={`table-cell ${pad} ${rowHeight} ${align(c)} ${width(c)} ${colLine} ${c.isSecondary ? "table-secondary" : ""}`}>
                    <CellValue value={r.cells[c.id]} kind={c.kind} />
                  </Cell>
                ))}
              </Row>
            ))}
          </TableBody>
        </AriaTable>
      </EnclosedContext>
    </div>
  )
}
