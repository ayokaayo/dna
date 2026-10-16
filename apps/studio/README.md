# DNA workspace

A portal, contract library, live screen/theme canvas and assistant. Visitors work in an isolated browser workspace. Applied JSON is saved locally; proposals are never applied automatically. Undo history is kept for the current tab session (20 snapshots). Exports are portable screen specs and theme parameters.

## Local assistant

```sh
pnpm install --frozen-lockfile
pnpm --filter @dna/studio dev
```

Open http://127.0.0.1:4310. Sign into Claude Code using your subscription first. The server launches `claude` in a temporary empty directory with tools/MCP disabled, a two-turn bound and a three-minute deadline. It requests `fable` (override with `DNA_CLAUDE_MODEL`) with the configured `opus` fallback. No API key is needed locally. The endpoint accepts only the studio's own Host/Origin, JSON and custom header; Vite binds to loopback.

Ask about a component, request a theme, or ask for a screen. Inspect the proposal on Canvas, then Apply or Discard. Chat also recognizes `apply`, `undo`, `discard`, `run checks` and `export workspace` locally. Applying changes this browser's workspace; it never edits the repository or public site. The assistant currently returns a complete validated reply, with a working indicator and Stop control while it prepares it.

## Hosted assistant

The site works without credentials. To enable paid chat, configure these **server-side Vercel environment variables**, then redeploy:

- `ANTHROPIC_API_KEY`: your provider key. Never place it in VITE variables or the browser.
- `DNA_API_MODEL`: an API model identifier that supports structured outputs on your account.
- `DNA_ASSISTANT_ACCESS_TOKEN`: a separate long random access code for people allowed to use paid chat.

Enter only the separate access code under Connection. It stays in memory for the tab. The API key never goes to the client. The hosted handler never invokes the local CLI. Without all three variables, it reports unavailable and rejects POSTs without calling the provider. Enabling anonymous public chat would need a separate rate/budget and abuse-control policy; it is not enabled by this release.

The API adapter uses Anthropic's [structured output format](https://platform.claude.com/docs/en/build-with-claude/structured-outputs). Provider schemas contain structural constraints; DNA separately enforces size, exact props/slots, URL safety, fonts and theme constraints before rendering.

## Validation and preview boundary

- Screen specs and theme parameters only; no arbitrary CSS, JS, component implementation or token overrides.
- Bounded JSON, nodes and nesting. Theme fonts use an allowlist and compile under a fixed scope.
- Every change increments a client-owned revision. Late replies cannot overwrite edits, resets or cancelled requests.
- Preview is an opaque sandboxed iframe (`allow-scripts` only). The renderer checks parent source/origin, validates again and disables link navigation. Preview controls demonstrate component interaction; example buttons do not perform real product operations.
- Checks report component-contract validity and generated text contrast in both modes. They are not a full accessibility certification.
- Theme changes affect the canvas; the studio interface has its own light/dark control.
- Browser storage may be unavailable or full; the UI reports this and exports remain available.

## Checks

```sh
pnpm --filter @dna/studio test
pnpm --filter @dna/studio typecheck
# With the dev server running; uses the repository Playwright installation:
pnpm --filter @dna/studio check:browser
pnpm exec tsx apps/studio/scripts/check-layout.mts
pnpm exec tsx apps/studio/scripts/check-brand.mts
```

The browser script stubs assistant transport and never consumes subscription/API credits. Set `DNA_CHROMIUM` for another Chromium executable, `DNA_STUDIO_URL` for another URL and `DNA_STUDIO_EVIDENCE` for an output directory. Real subscription smoke tests are separate, bounded manual verification.

## Site build

```sh
pnpm --filter @dna/web gallery:site
pnpm --filter @dna/studio build
pnpm --filter @dna/studio package:site
```

Static output is `apps/studio/dist`, including `/library-legacy/`. The hosted function is prebundled into `apps/studio/generated/hosted.mjs`; `api/assistant.js` is its checked-in entry. Both the root page and server headers preserve `noindex`. See [deployment instructions](../../docs/deploy.md).

Before enabling hosted chat, test the chosen API model with a component answer, a theme proposal and a screen proposal. The adapter accepts both `VERCEL_URL` and `VERCEL_BRANCH_URL` for authenticated preview requests. Output is capped at 12,000 tokens and 512 KB; long proposals receive a smaller-request error, so test realistic screen sizes before changing that cap. No live API request has been tested without the owner's key.

For an offline smoke test of the exact built files and disabled hosted function, run `pnpm exec tsx apps/studio/scripts/serve-built.ts` from the repository root after the site build. It serves port 4311 on loopback and explicitly disables API credentials in its process.

## Portfolio tour

Home fits the current screen into a desktop viewport and puts three shortcuts above it. Canvas uses a compact toolbar for examples, presets, mode, phone width, fit/actual size, undo and browser fullscreen. The right panel switches between Assistant and Parameters without dropping drafts. Valid manual changes stage immediately; incomplete input blocks Apply and can be reset. File import/export and the JSON inspector live under Parameters.

Library keeps Catalog, Elements, Mutations and Reactions together. Component categories start collapsed; a direct component link opens its category. The catalog shows live inert thumbnails with measured fitting and explicit widths for fields, media and framed regions, while component pages expose contracts, reaction tables and Try in canvas. Mutations compares Zero, Punch and Orbit on the same screen. Portal chrome uses its own generated portfolio theme, sourced from the folio sage accent in `src/portfolio.theme.json`. Zero specimens and Elements remain explicitly scoped to Zero; iframe previews keep their selected theme. The sidebar Find field filters pages and every component in place. ⌘K/Ctrl+K focuses the field, Escape clears it, and Enter opens the first match. Results keep their real links and selecting one restores the navigation. Inert thumbnails disable their own global shortcuts. Assistant thinking and first-load preview status use the DNA loading animation, with a still mark for reduced motion.

On narrow screens, navigation and tools use the existing modal drawers. Closing the tools returns to the preview. Fullscreen hides the surrounding portal and browser Escape restores it. Fits use measured, bounded messages from the isolated preview; actual size remains available for interaction testing.
