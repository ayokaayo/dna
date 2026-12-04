# Bloc components: plan and review

Written 2026-12-04, before building. Bloc is a nurse roster re-planning prototype (repo `ayokaayo/bloc`, consumes DNA as a git submodule at `vendor/dna`). This is the set of DNA pieces it needs so design can start once the product decisions are made.

## Scope

Web only. Every new contract declares `platforms: ["web"]` and is listed in `WEB_ONLY` in `catalog.ts`; the native renderer and its conformance suite skip those names, and a contracts test keeps `WEB_ONLY` and `platforms` in step.

| Contract | Layer | What it is | Built on |
| --- | --- | --- | --- |
| `RosterGrid` | compound | Nurses as rows, the month's days as columns, a shift code in each cell. Cell kinds (day, night, off, leave, training) and states (gap, conflict, changed), selection, sticky header and name column, optional coverage rows under the grid and a legend. | Own ARIA grid (roving tabindex): React Aria's Table selects rows, not cells. |
| `Calendar` | molecule | A month you pick a day or a range in, with optional marks on days (a gap, a change). | RAC `Calendar` / `RangeCalendar` |
| `DatePicker` | compound | A date field that opens a calendar; `mode: "single" \| "range"` (an absence runs from a day to a day). | RAC `DatePicker` / `DateRangePicker` |
| `Drawer` | compound | A titled side panel. `overlay` slides over the page from the end; `inline` sits beside the content as a region, so the grid stays visible while a manager works an incident. | RAC `ModalOverlay` / plain `aside` |
| `Popover` | compound | A small titled panel opened from a button: a cell's detail, a quick choice. On web it can also anchor to any element (a roster cell) through `triggerRef`. | RAC `DialogTrigger` + `Popover` |
| `AppNav` | organism | The app's sidebar: product name, grouped items with icons and counts, the current page, and a collapsed (icons only) mode. | `nav` + RAC `Link` |
| `BarChart` | molecule | Vertical bars with an optional target line; bars under target are marked by pattern and a mark, not colour alone. Coverage per day. | Plain elements, no chart library |
| `Sparkline` | atom | One line of values in a text-sized box, with an optional target line and the last point marked. | Inline SVG |
| `CanvasNode` | compound | A node for the presentation canvas: kind (screen, flow, decision, state, doc, alternative), title, eyebrow, description, status, optional thumbnail, links that open in their own tab. | Plain elements |

Plus, outside the catalog (helpers, like `ToastRegion`): canvas edge and handle utilities in `styles.css` and a `CanvasEdgeLabel` element, documented in `docs/canvas.md` with the xyflow wiring for Bloc.

New dependency: `@internationalized/date` in `@dna/web`, pinned to the version React Aria already installs. Contract props take dates as ISO strings (`2026-12-04`), so specs stay JSON.

## Decisions

- **xyflow stays in Bloc, not DNA.** DNA would otherwise carry a heavy, canvas-only dependency into every consumer and into its tests. DNA draws the node and styles edges and handles through class names Bloc passes in (`className` on `Handle` and edges); Bloc owns the canvas, layout and routing.
- **One grid component, not Table plus extras.** Table caps at 8 columns and selects rows. The roster needs cell selection, ~32 × 31 cells, sticky axes and per-cell states, so it is its own contract. Rows are memoised and cells are plain elements; no virtualisation at this size.
- **Coverage lives in the grid as rows.** Separate charts cannot line their bars up with the grid's day columns. `RosterGrid` takes optional coverage rows (required vs assigned per shift per day) drawn as counts under the grid, with a gap marked. `BarChart` is for summaries elsewhere (a day's coverage across the month, a panel's impact).
- **State never relies on colour.** Gap: dashed danger edge and a mark. Conflict: warning corner mark. Changed: a dot. Each also goes into the cell's accessible name ("Ana Costa, Tue 9, Night, conflict").
- **Inline drawer as the default.** Re-planning means comparing; a modal panel hides the grid you are changing.

## Cut or merged

- Top navigation bar: `PageHeader` already gives sections as tabs; one sidebar is enough.
- Separate `DateRangePicker` / `RangeCalendar` contracts: merged into `DatePicker` and `Calendar` as `mode`.
- Meter, line/area/donut charts, a chart library: not needed by the brief.
- A candidate list for "best option to cover": product-specific, composed in Bloc from `Card`, `List` and `Badge`.
- Native implementations, mobile drawer for `AppNav`, right-to-left keyboard in `RosterGrid`: later.

## Review (self-critique before building)

- **Risk: the custom grid's keyboard and a11y.** Mitigated by following the ARIA grid pattern exactly (one tab stop, arrows, Home/End, Ctrl+Home/End, Page Up/Down by week, Enter to act, Space to select) and by tests for movement, selection and names, plus axe through the conformance suite.
- **Risk: performance at 32 × 31.** About 1,000 cells plus coverage rows; plain DOM and memoised rows are enough. Flag if Bloc grows to several months on screen.
- **Risk: shift codes are Catalan/Spanish practice** (M matí, T tarda, N nit). The contract takes any 1 to 3 character code with a `kind` for styling, so Bloc decides the codes.
- **Risk: tokens have no width scale.** Roster cells use `control.md` squares; the name column is a `@utility` calculated from control sizes, so it still follows the theme.
- **Risk: gallery space.** The roster example is wide; the library scrolls it sideways in its own box.
- **Unknown: canvas thumbnails.** `CanvasNode` takes an image URL; Bloc decides whether those are screenshots or nothing.
