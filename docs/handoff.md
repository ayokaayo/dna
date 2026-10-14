# Handoff

Read this first in a new session. Project memory is off, so this file and the rest of `docs/` are the memory. Keep it current: update it whenever a decision is made or a piece lands.

Last updated 2026-10-14.

## What DNA is

An AI-first, platform-agnostic design system for web and React Native/Expo, owned by Miguel. Code and tokens are the source of truth; every page and doc agents read is generated from the contracts.

- Look: neutral greyscale, 6 px corners, Inter for text and IBM Plex Mono for code, Phosphor icons. Fields are light grey at rest and turn white while focused; control strokes rest as a hairline (theme zero uses strokes "soft") and reach 3:1 on hover and focus, except check boxes, radios and switches, which rest at 3:1. Regular is the base icon weight; progress and index tabs and content icons (lists, empty states) use duotone. The two "more" dots draw bold, since their fill glyph is a solid pill.
- Strokes meet 3:1 and are never doubled: focus thickens a control's own stroke inward.
- Disabled looks the same for every variant and always wins.
- Motion is centralised in tokens. Build bottom-up.
- Taxonomy, chemistry to biology: elements (tokens) → atoms → molecules → compounds → organisms → ecosystems. A slot only accepts contracts from its own layer or below (`LAYER_RANK`).

## Where things are

- Repo `ayokaayo/dna`. Work happens on `prototype/milestone-1` (draft PR #1). `main` is old. A session told to use its own branch pushes there (Vercel gives it a preview URL) and opens a PR into `prototype/milestone-1`.
- `packages/contracts`: Zod contracts via `defineContract`, one per component, with examples, events, a11y and a loading ghost. `catalog.ts` registers them.
- `packages/web`: React 19 + React Aria Components + Tailwind v4 (token-only utilities, `@utility` blocks in `src/styles.css`) + tailwind-variants.
- `packages/native`: React Native 0.86 + react-native-svg. Same contracts, same names. Apps load the theme's fonts themselves: theme zero needs Inter (400, 500, 600) and IBM Plex Mono (400), e.g. from `@expo-google-fonts/inter` and `@expo-google-fonts/ibm-plex-mono`. The tokens name the family ("Inter") plus a numeric weight; on Android each weight is a separate font file, so mapping weight to file is still open (a follow-up for the first native app). Without the fonts, text falls back to the system font.
- `packages/web/gallery`: the library site. `pnpm --filter @dna/web gallery:site` builds `gallery/dist/site/index.html`.
- `examples/screens`: organism specs (JSON) rendered by both platforms.
- AI-native components (chat, human in the loop): plan, decisions and open list in `ai-native.md`.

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

- PageHeader (2026-10-13) is an organism: back link, eyebrow, title (h1 by default) with up to two status marks, description, up to three actions (one primary), then optional sections. Sections are line tabs under the header that switch the page body in place; the default slot holds one panel per section. Below the medium size class (600px of container width) the actions drop under the title, on web and native. Tabs over jump links was the recommended option on a decision card; if Miguel picks jump links or both, that is a follow-up.

- Size classes (2026-10-13): components that change layout with width use the breakpoint tokens (medium 600px, expanded 840px) and measure their container, not the window. CSS container queries can't read variables, so styles.css writes the values out and a web test keeps them equal to the tokens. Native measures with onLayout and reads `tokens.breakpoint`.
- Grid reflows by default: at most two columns below expanded, one below medium. `reflow: false` keeps fixed columns (icon grids).
- Screens live in `examples/screens/*.json`; every one is rendered, axe-checked and loaded as ghosts by the web tests. `project-detail.json` is PageHeader with sections (cards, activity list, files table, settings form).
- Lint works again: `eslint.config.js` (typescript-eslint recommended). `pnpm run ci` passes end to end.

- Section (organism): a titled, unboxed part of a page, a region named by its heading (h2 by default), with up to two actions beside the heading (link, button or menu, never a primary). Metric (molecule): label, large value, optional change with direction and sentiment (down can be good news); the direction is spoken in words. Both web and native.
- Screens now: workspace, dashboard, project detail, account settings.

- Navigation (2026-10-13), rebuilt after Cloudflare's dashboard at Miguel's request. The dashboard itself needs his login and is blocked from the cloud container, so the values come from Cloudflare's open-source component library, Kumo (`@cloudflare/kumo` 2.14.0, MIT), which the dashboard is built with. Colours and fonts stay the DNA theme's; sizes and motion are Cloudflare's, as tokens: `size.sidebar.md` 260px, `size.sidebar.rail` 57px, `size.bar.md` 58px (top bar and sidebar header, so their lines meet), `size.bar.sm` 48px (sidebar bottom bar), `size.nav.md` 34px rows, `duration.layout` 250ms, `easing.layout` cubic-bezier(.77,0,.175,1).
  - Sidebar: header slot (account switcher), search slot, groups with small labels, rows with muted icons, counts and dashed New/Beta tags, sections with a chevron that open their pages along a guide line (open by themselves when they hold the current page), and a bottom bar with the collapse button plus an optional footer slot for quick actions and short status (no placeholder text, per Miguel). Collapsed: a 57px icon rail, labels clipped, group labels become dividers, tags/counts/chevrons/footer hide, labels show in tooltips, a section's icon reopens the sidebar on it, the search becomes a magnifier that reopens it and focuses the field. `peek` (off by default, as in Kumo) opens the rail over the page on hover. Rows keep their icons fixed while collapsing.
  - TopNav: optional brand, optional `title` (the section), links, actions; 58px.
  - AppShell `layout`: `beside` (default, Cloudflare: sidebar full height, top bar beside it, so collapsing slides the bar and screen) or `across`. The shell fills its parent's height and the screen scrolls on its own; the gallery gives shell stages a bounded height. Below 840px the sidebar is a drawer (always expanded there, no collapse button). Cloudflare switches at 768px; DNA keeps its own expanded size class.
  - SearchBar (molecule): magnifier, field, ⌘K keycaps (Ctrl K off Apple). ⌘K focuses it from anywhere; Escape clears then leaves. `lg` is the large search on a soft ring. Native has no keycaps or shortcut. Kumo has no command palette wiring either; a palette is a follow-up.

- Popover (2026-10-13), an organism modelled on Cloudflare's account switcher, at Miguel's request that one component serve as account switcher, context menu and expanded tooltip. `openOn`: `press` (a trigger opens it), `context` (right-click, the ContextMenu key or Shift+F10; opens at the pointer, no arrow), `hover` (rest the pointer 600ms or focus; content only, non-modal). The panel stacks: content (default slot), an optional search that filters `options` (the `selected` one checked), then up to four `actions` under a line. An arrow points at the trigger. On native it is a sheet from the bottom; context and hover open on a long press. The sidebar header in `workspace.json` now uses it instead of a Menu.
- StatusDot (2026-10-13): always two colours, the tone's fill inside a 1px ring two scale steps darker (`border.mark-<tone>` roles, both modes), per Miguel.
- Bars (2026-10-13): `size.bar.md` and `size.bar.sm` include the bar's 1px line, on the top nav as on the sidebar header and footer, so the sidebar and top nav lines meet (Miguel caught a 1px step).
- Placeholder people in demos, screens and tests come from Miguel's list: Miguel Ferreira, Vinna Garciano, Catalin Sendresc, Ciprian Secara, Ushabel Areopagita, Norma Torres, Leonito Jensen, Purita Otadoy, André Carvalho, Tiago Gonçalves, Bruno Costa, Horatiu Caprar, Oviviu Stan, Mihai Craciunescu, Raul Ianosiga, Mihai Jurumoni, Robert Simofi. Use these for any new example.
- CommandPalette (2026-10-13), an organism: ⌘K (Ctrl+K) opens a field over the page with results in groups (pages, actions); labels and `keywords` both match; Up/Down, Enter; Escape clears then closes; ⌘K again closes. Pages with an href are followed (or routed through onNavigate), others fire run. Its trigger slot takes the app's SearchBar, which then becomes a button that opens the palette and leaves ⌘K to it; collapsed, the sidebar magnifier opens the palette directly. Native opens it full screen with Cancel, no shortcut. Kumo has no palette, so this is DNA's own design (Linear/Raycast pattern). The workspace screen's quick search uses it, with every sidebar page and three actions.
- Sidebar `rememberAs` (2026-10-13): keeps collapsed or expanded between visits under a key (web: localStorage, wrapped so blocked storage just forgets; native: the `storage` prop, any AsyncStorage-like store). The workspace uses `rememberAs: "workspace"`. Native rail: a long press on a collapsed icon shows its label beside the rail for 1.5s, in a Modal so the rail doesn't clip it.
- Popover actions take `items`: a one-level submenu (web: opens beside, Right/Left arrows; native: replaces the sheet with a Back row). Without a search, typing a letter jumps to the next matching option (React Aria's type-ahead).

- Strategy (2026-10-14, Miguel): DNA is a **framework** that makes any design system agent-native; Miguel's own system (theme zero and its components) is the proof of concept and showcase. It is agent agnostic: DNA ships tools (in-repo enforcement, a typed engine, the `dna` CLI plus an Agent Skill, then an MCP server) and never its own harness; the studio, later, drives whichever agent the person runs. Full analysis and phases: the Claude Doc "DNA as an agent-driven tool" (https://claude.ai/code/artifact/65c6dee3-40a1-4af7-a21d-4fd6a00f6a5b). Spec v2 (behaviour) takes its requirements from `apps/prototype/SPEC-GAPS.md`.
- Phase 1, first slice (2026-10-14): `validateScreen` issues carry a stable `code` (`ISSUE_CODES`), and where known `expected` values and a "did you mean" `suggestion`. `dna validate --json` prints a machine report. `dna catalog --out dir` writes `catalog.json`, `components/<Name>.json` and `llms.txt` (`agentCatalog()`, `llmsTxt()` in `@dna/contracts`). `@dna/eslint-plugin` adds `dna/no-raw-values` (raw colours, raw lengths in `style`, Tailwind arbitrary values), on for `apps/**`.
- Phase 1, preview (2026-10-14): `@dna/preview` draws a spec with `@dna/web` and, through react-native-web, with `@dna/native` in a 390-wide phone, as one self-contained page; an invalid spec shows its coded issues instead. `dna preview <file>` serves it with live reload (watches the folder, so replace-on-save works); `dna shot <file>` writes a PNG with playwright-core and a system Chrome, Playwright's browsers or `DNA_CHROMIUM`. App frames (`AppShell`) get a window-sized pane with no padding. "Did you mean" now counts swapped letters as one edit. Found while previewing: web TextField doesn't show the required asterisk that native does, and the native TopNav truncates its title to nothing on a phone when the actions keep their labels.
- Phase 1, theme minting (2026-10-14): `checkTheme(params)` and `themeJsonSchema()` in `@dna/tokens/studio`; `compileLive` now also returns `native`, built by `build/native.ts`, the same function the build uses (a test proves live zero equals built zero). `NativeTheme` is widened so a runtime theme type-checks, and `DnaProvider`'s `theme` takes a name or a theme object. `dna theme check|export|schema`; `--theme` on `dna preview` and `dna shot`; `dna catalog` writes `theme.schema.json`. Example: `examples/themes/harbor.theme.json`. Minting exposed that `Metric` stepped its value down at a fixed 160 px, so larger theme type overflowed; the cut-off is now 5.75 × display.md on both platforms (unchanged for zero).

## Open list

1. Grid `compactColumns: 2` keeps two columns on phones for small cells (the dashboard's metrics). Built on the recommended option of a decision card; if Miguel picks a scrolling row or keeping them stacked, change it.
2. Navigation: native tests print act() warnings from the width animation. The palette has no recent items or async results yet.
3. Native Table has no sort control.
4. Library redesign later, per `library-vision.md`.
5. Native device check; promote saved themes into the repo.
6. Popover: submenus are one level deep; the context mode has no native equivalent beyond long press.
7. Phase 1, still to build: `@dna/mcp` (catalog, validate, shot and theme tools), an Agent Skill, a JSX checker in `dna validate`, publishing the packages privately, and the eval harness.
