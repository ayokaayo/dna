import { RosterGridContract, type InputPropsOf, type RosterCellValue } from "@dna/contracts"
import { parseDate, type CalendarDate } from "@internationalized/date"
import { memo, useCallback, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { useLocale } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"

export type RosterCellRef = { rowId: string; date: string }

export type RosterGridProps = InputPropsOf<typeof RosterGridContract> & {
  onSelectionChange?: (cells: RosterCellRef[]) => void
  onCellAction?: (cell: RosterCellRef) => void
  /** Controlled selection. Leave unset to let the grid keep its own. */
  selectedCells?: RosterCellRef[]
}

type Parsed = ReturnType<typeof RosterGridContract.props.parse>
type Row = Parsed["rows"][number]
type Coverage = Parsed["coverage"][number]

const KIND_WORD: Record<RosterCellValue["kind"], string> = { day: "", night: "Night", off: "Off", leave: "Leave", training: "Training" }
const STATE_WORD: Record<NonNullable<RosterCellValue["state"]>, string> = { gap: "Gap", conflict: "Conflict", changed: "Changed" }

const key = (rowId: string, date: string) => `${rowId}|${date}`
const isWeekend = (d: CalendarDate) => {
  const day = new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay()
  return day === 0 || day === 6
}

/**
 * A month of shifts as an ARIA grid. Day cells are the grid's stops: one tab stop for the whole grid, arrow keys
 * between cells, Space to select and Enter to open. Coverage rows are part of the grid but cannot be selected.
 * Built by hand because React Aria's Table selects rows, not cells.
 */
export function RosterGrid(props: RosterGridProps) {
  const p = parseProps(RosterGridContract, props)
  const { locale } = useLocale()
  const dates = useMemo(() => {
    const start = parseDate(p.startDate)
    return Array.from({ length: p.days }, (_, i) => start.add({ days: i }))
  }, [p.startDate, p.days])
  const iso = useMemo(() => dates.map((d) => d.toString()), [dates])
  const weekends = useMemo(() => dates.map(isWeekend), [dates])
  const fmt = useMemo(
    () => ({
      narrow: new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" }),
      long: new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }),
    }),
    [locale],
  )
  const asDate = (d: CalendarDate) => new Date(Date.UTC(d.year, d.month - 1, d.day))
  const legendWord = useMemo(() => new Map(p.legend.map((l) => [l.code, l.label])), [p.legend])

  const rowCount = p.rows.length + p.coverage.length
  const [focus, setFocus] = useState({ r: 0, c: 0 })
  const cells = useRef(new Map<string, HTMLElement>())
  const register = useCallback((r: number, c: number, el: HTMLElement | null) => {
    if (el) cells.current.set(`${r}:${c}`, el)
    else cells.current.delete(`${r}:${c}`)
  }, [])

  const [ownSelection, setOwnSelection] = useState<Set<string>>(new Set())
  const selection = useMemo(
    () => (props.selectedCells ? new Set(props.selectedCells.map((s) => key(s.rowId, s.date))) : ownSelection),
    [props.selectedCells, ownSelection],
  )
  const selecting = p.selectionMode !== "none"

  const moveTo = (r: number, c: number) => {
    const next = { r: Math.max(0, Math.min(rowCount - 1, r)), c: Math.max(0, Math.min(p.days - 1, c)) }
    setFocus(next)
    cells.current.get(`${next.r}:${next.c}`)?.focus()
  }

  const toggle = (r: number, c: number) => {
    const row = p.rows[r]
    if (!selecting || !row) return
    const k = key(row.id, iso[c]!)
    const next = new Set(p.selectionMode === "single" ? (selection.has(k) ? [] : [k]) : selection)
    if (p.selectionMode === "multiple") {
      if (next.has(k)) next.delete(k)
      else next.add(k)
    }
    if (!props.selectedCells) setOwnSelection(next)
    props.onSelectionChange?.([...next].map((s) => ({ rowId: s.split("|")[0]!, date: s.split("|")[1]! })))
  }

  const act = (r: number, c: number) => {
    const row = p.rows[r]
    if (row) props.onCellAction?.({ rowId: row.id, date: iso[c]! })
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const { r, c } = focus
    const ctrl = e.ctrlKey || e.metaKey
    const moves: Record<string, () => void> = {
      ArrowUp: () => moveTo(r - 1, c),
      ArrowDown: () => moveTo(r + 1, c),
      ArrowLeft: () => moveTo(r, c - 1),
      ArrowRight: () => moveTo(r, c + 1),
      Home: () => (ctrl ? moveTo(0, 0) : moveTo(r, 0)),
      End: () => (ctrl ? moveTo(rowCount - 1, p.days - 1) : moveTo(r, p.days - 1)),
      PageUp: () => moveTo(r, c - 7),
      PageDown: () => moveTo(r, c + 7),
      " ": () => toggle(r, c),
      Enter: () => act(r, c),
    }
    const run = moves[e.key]
    if (!run) return
    e.preventDefault()
    run()
  }

  return (
    <div className="flex flex-col gap-sm min-w-none max-h-full" data-dna="RosterGrid">
      <div className="min-w-none min-h-none overflow-auto bg-bg-surface stroke border-border-default">
        <table role="grid" aria-label={p.label} aria-rowcount={rowCount + 1} aria-colcount={p.days + 1} className="roster" onKeyDown={onKeyDown}>
          <thead>
            <tr role="row">
              <th role="columnheader" scope="col" className="roster-corner roster-name px-sm text-start font-text text-label-sm text-fg-muted">
                {p.rowHeader}
              </th>
              {dates.map((d, c) => {
                const today = p.today === iso[c]
                return (
                  <th
                    key={iso[c]}
                    role="columnheader"
                    scope="col"
                    className="roster-day font-text text-label-sm tabular-nums"
                    data-weekend={weekends[c] ? "" : undefined}
                    data-today={today ? "" : undefined}
                  >
                    <span aria-hidden className="flex flex-col items-center">
                      <span className="text-fg-subtle">{fmt.narrow.format(asDate(d))}</span>
                      <span>{d.day}</span>
                    </span>
                    <span className="sr-only">
                      {fmt.long.format(asDate(d))}
                      {today ? ", today" : ""}
                    </span>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {p.rows.map((row, r) => (
              <RosterRow
                key={row.id}
                row={row}
                r={r}
                iso={iso}
                weekends={weekends}
                focusCol={focus.r === r ? focus.c : -1}
                selectedCols={selecting ? iso.map((d, c) => (selection.has(key(row.id, d)) ? c : -1)).filter((c) => c >= 0).join(",") : null}
                interactive={selecting || props.onCellAction !== undefined}
                legendWord={legendWord}
                register={register}
                onPress={(c) => {
                  setFocus({ r, c })
                  toggle(r, c)
                }}
                onDouble={(c) => act(r, c)}
              />
            ))}
          </tbody>
          {p.coverage.length > 0 && (
            <tbody className="roster-coverage">
              {p.coverage.map((cov, i) => (
                <CoverageRow
                  key={cov.id}
                  cov={cov}
                  r={p.rows.length + i}
                  days={p.days}
                  weekends={weekends}
                  focusCol={focus.r === p.rows.length + i ? focus.c : -1}
                  register={register}
                  onPress={(c) => setFocus({ r: p.rows.length + i, c })}
                />
              ))}
            </tbody>
          )}
        </table>
      </div>
      <Legend legend={p.legend} rows={p.rows} coverage={p.coverage} />
    </div>
  )
}

interface RowProps {
  row: Row
  r: number
  iso: string[]
  weekends: boolean[]
  focusCol: number
  /** Selected columns as "1,4"; a string so the row only re-renders when its own selection changes. null when nothing can be selected. */
  selectedCols: string | null
  interactive: boolean
  legendWord: Map<string, string>
  register: (r: number, c: number, el: HTMLElement | null) => void
  onPress: (c: number) => void
  onDouble: (c: number) => void
}

/** One person's row. Memoised on its props, so moving focus or selecting re-renders two rows, not the month. */
const RosterRow = memo(
  function RosterRow({ row, r, iso, weekends, focusCol, selectedCols, interactive, legendWord, register, onPress, onDouble }: RowProps) {
    const selected = new Set(selectedCols ? selectedCols.split(",").map(Number) : [])
    return (
      <tr role="row">
        <th role="rowheader" scope="row" className="roster-name roster-sticky px-sm text-start font-text">
          <span className="block truncate text-label-md text-fg-default">{row.name}</span>
          {row.detail && <span className="block truncate text-label-sm text-fg-muted">{row.detail}</span>}
        </th>
        {iso.map((d, c) => {
          const cell = row.cells[c] ?? null
          const spoken = cell ? [legendWord.get(cell.code) ?? [cell.code, KIND_WORD[cell.kind]].filter(Boolean).join(" "), cell.state && STATE_WORD[cell.state], cell.note].filter(Boolean).join(", ") : "Empty"
          return (
            <td
              key={d}
              ref={(el) => register(r, c, el)}
              role="gridcell"
              tabIndex={focusCol === c ? 0 : -1}
              aria-selected={selectedCols === null ? undefined : selected.has(c)}
              className="roster-cell font-text text-label-md"
              data-kind={cell?.kind}
              data-state={cell?.state}
              data-weekend={weekends[c] ? "" : undefined}
              data-selected={selected.has(c) ? "" : undefined}
              data-interactive={interactive ? "" : undefined}
              onClick={() => onPress(c)}
              onDoubleClick={() => onDouble(c)}
            >
              <span aria-hidden>{cell?.code}</span>
              <span className="sr-only">{spoken}</span>
            </td>
          )
        })}
      </tr>
    )
  },
  (a, b) =>
    a.row === b.row && a.focusCol === b.focusCol && a.selectedCols === b.selectedCols && a.iso === b.iso && a.interactive === b.interactive && a.legendWord === b.legendWord,
)

function CoverageRow(props: { cov: Coverage; r: number; days: number; weekends: boolean[]; focusCol: number; register: RowProps["register"]; onPress: (c: number) => void }) {
  const { cov, r } = props
  return (
    <tr role="row">
      <th role="rowheader" scope="row" className="roster-name roster-sticky px-sm text-start font-text text-label-sm text-fg-muted">
        {cov.label}
      </th>
      {Array.from({ length: props.days }, (_, c) => {
        const need = cov.required[c]
        const have = cov.assigned[c]
        const short = need !== undefined && have !== undefined && have < need
        return (
          <td
            key={c}
            ref={(el) => props.register(r, c, el)}
            role="gridcell"
            aria-readonly
            tabIndex={props.focusCol === c ? 0 : -1}
            className="roster-cell font-text text-label-sm tabular-nums"
            data-state={short ? "gap" : undefined}
            data-weekend={props.weekends[c] ? "" : undefined}
            onClick={() => props.onPress(c)}
          >
            <span aria-hidden>{have ?? ""}</span>
            <span className="sr-only">{have === undefined ? "No count" : need === undefined ? `${have}` : `${have} of ${need}${short ? `, ${need - have} short` : ""}`}</span>
          </td>
        )
      })}
    </tr>
  )
}

/** The codes as given, then the states the grid is using, each drawn as a small cell so it matches what it explains. */
function Legend({ legend, rows, coverage }: { legend: Parsed["legend"]; rows: Row[]; coverage: Coverage[] }) {
  const used = new Set(rows.flatMap((r) => r.cells.map((c) => c?.state).filter(Boolean)))
  if (coverage.some((c) => c.assigned.some((a, i) => a < (c.required[i] ?? 0)))) used.add("gap")
  const states = (["gap", "conflict", "changed"] as const).filter((s) => used.has(s))
  if (legend.length === 0 && states.length === 0) return null
  return (
    <ul aria-label="Legend" className="flex flex-wrap items-center gap-sm font-text text-label-sm text-fg-muted">
      {legend.map((l) => (
        <li key={l.code} className="flex items-center gap-xs">
          <span aria-hidden className="roster-cell roster-swatch font-text text-label-sm" data-kind={l.kind}>
            {l.code}
          </span>
          <span>
            <span className="sr-only">{l.code}: </span>
            {l.label}
          </span>
        </li>
      ))}
      {states.map((s) => (
        <li key={s} className="flex items-center gap-xs">
          <span aria-hidden className="roster-cell roster-swatch" data-state={s} />
          <span>{STATE_WORD[s]}</span>
        </li>
      ))}
    </ul>
  )
}
