# Handoff

Read this first in a new session. Project memory is off, so this file and the rest of `docs/` are the memory. Keep it current: update it whenever a decision is made or a piece lands.

Last updated 2026-12-04.

## What DNA is

An AI-first, platform-agnostic design system for web and React Native/Expo, owned by Miguel. Code and tokens are the source of truth; every page and doc agents read is generated from the contracts.

- Look: mono greyscale, square corners, IBM Plex Mono, Phosphor icons. Fill is the base icon weight; progress and index tabs and content icons (lists, empty states) use duotone. The two "more" dots draw bold, since their fill glyph is a solid pill.
- Strokes meet 3:1 and are never doubled: focus thickens a control's own stroke inward.
- Disabled looks the same for every variant and always wins.
- Motion is centralised in tokens. Build bottom-up.
- Taxonomy, chemistry to biology: elements (tokens) → atoms → molecules → compounds → organisms → ecosystems. A slot only accepts contracts from its own layer or below (`LAYER_RANK`).

## Where things are

- Repo `ayokaayo/dna`. Work happens on `prototype/milestone-1` (draft PR #1). `main` is old. A session told to use its own branch pushes there (Vercel gives it a preview URL) and opens a PR into `prototype/milestone-1`.
- `packages/contracts`: Zod contracts via `defineContract`, one per component, with examples, events, a11y and a loading ghost. `catalog.ts` registers them.
- `packages/web`: React 19 + React Aria Components + Tailwind v4 (token-only utilities, `@utility` blocks in `src/styles.css`) + tailwind-variants.
- `packages/native`: React Native 0.86 + react-native-svg. Same contracts, same names.
- `packages/web/gallery`: the library site. `pnpm --filter @dna/web gallery:site` builds `gallery/dist/site/index.html`.
- `examples/screens`: organism specs (JSON) rendered by both platforms.

## Commands and gotchas

- Web: `cd packages/web && pnpm build && pnpm test` (vitest + axe on every example). Every class a component uses must exist in `dist/styles.css`; React Aria's default class names don't, so give RAC parts an explicit className.
- Native: `cd packages/native && pnpm test` (jest + RNTL 14). `render` and `fireEvent` are async: await them. No `UNSAFE_root`; use `toHaveBeenCalledTimes(1)`. Container roles (list, grid, tablist) are found by testID in conformance.
- TypeScript is strict with `exactOptionalPropertyTypes`: use conditional spreads, not `prop={maybeUndefined}`.

## Deploy

See `deploy.md`. Every push to `prototype/milestone-1` deploys to https://dna.miguelangelo.tech (Vercel project `dna`, team kaayo; DNS is a Cloudflare CNAME `dna` → `cname.vercel-dns.com`, DNS only). miguelangelo.tech/dna redirects there (folio repo). The claude.ai artifact copy is published from `gallery/dist/index.html` for in-chat review.

## Working with Miguel

- Visual decisions go to Miguel as a decision card with a recommendation; keep building on the recommended option meanwhile.
- Merges to his repos and anything public wait for his word. Pushing straight to folio `master` is blocked: open a PR.
- He often works from his phone. His Mac copy lives at `~/code/dna`; to sync it, bundle the repo (`git bundle create … --all`), copy it to `~/code/dna/.dna.bundle`, then fast-forward from it there.

## Decisions log

- Card is an organism: it can hold anything below it.
- Tables: React Aria Table now; add TanStack Table only when filtering or grouping is needed. On native, rows become blocks of header/value lines.
- Divider has `pattern`: solid, dotted, dashed, wave, zigzag.
- Phone widths (2026-10-13), decided at component level rather than patched in the library:
  - Index tabs: the tray scrolls sideways when its tabs outgrow the row (web and native).
  - Progress tabs: on a narrow row the current step takes the room the others give up; a step too narrow for its label shows only its marker, and the label stays in its accessible name. The current step always keeps its label.
  - Check controls (Checkbox, Switch, Radio, the Table's selection box) are positioned, so React Aria's hidden input stays inside them and can't widen a scrolling parent.

- PageHeader (2026-10-13) is an organism: back link, eyebrow, title (h1 by default) with up to two status marks, description, up to three actions (one primary), then optional sections. Sections are line tabs under the header that switch the page body in place; the default slot holds one panel per section. Below 36rem (container width) the actions drop under the title, on web and native. Tabs over jump links was the recommended option on a decision card; if Miguel picks jump links or both, that is a follow-up.

- Bloc components (2026-12-04), plan and review in `bloc-components.md`: RosterGrid, Calendar, DatePicker, Drawer, Popover, AppNav, BarChart, Sparkline, CanvasNode, plus canvas helpers (`canvas.md`). All web-only for now: `platforms: ["web"]` and listed in `WEB_ONLY` in `catalog.ts`, which the native renderer and its tests skip.
  - RosterGrid is a hand-built ARIA grid (cell selection, which React Aria's Table lacks). Coverage rows live inside it so counts line up with the days.
  - xyflow stays in Bloc. DNA themes it through xyflow's `--xy-*` variables on `canvas-pane`, and class names Bloc passes to edges and handles.
  - Dates in contracts are ISO strings (`IsoDate` in `date.ts`); web turns them into `@internationalized/date` values.

## Open list

1. Full organism screens composed from what exists, starting with a detail page built on PageHeader.
2. Native Table has no sort control.
3. Library redesign later, per `library-vision.md`.
4. Native device check; promote saved themes into the repo.
5. Native renderers for the Bloc components (everything in `WEB_ONLY`).
6. Visual pass on the Bloc components with Miguel: roster cell states, selected vs focused ring, night cells.
