# Home, navigation and preview readiness — 2026-10-16

## Request and implementation

- Separate primary navigation from Library references/categories with a quiet rule below Checks.
- Replace the rigid Home introduction with a short product pitch, restrained sage emphasis and links to the system's capabilities. Retain the live fitted canvas and fullscreen.
- Start desktop with the navigation collapsed and assistant open. Respect explicit panel changes during navigation; preserve the mobile sheet behaviour.
- Remove route-triggered panel width changes and reset scroll before paint. Fade page content using DNA duration/easing tokens; skip it for reduced motion.
- Wait for initial iframe fonts, measurement and fitted geometry before revealing the screen. The loading mark is DNA's own animation. Bound stylesheet/font waits, discard late fonts after timeout, deduplicate the ready handshake and retain the visible frame while editing.
- Measure AppShell's container before its first paint so a default-open assistant doesn't flash on a narrow screen.

## Verification

- `pnpm run ci`: passed (build, typecheck, lint, unit/conformance tests, six screen specifications).
- `check-brand.mts`: passed, including light/dark accessibility, inline search and extended keyboard search, all 65 catalog specimens, theme isolation and reduced-motion DNA thinking mark.
- `check-browser.mts`: passed, including all 65 component routes, preview/apply/discard/undo, import/export, assistant proposal/cancellation mechanics, sandbox isolation, accessibility and phone layout. Transport stubbed; no paid requests.
- `check-layout.mts`: passed against development and packaged production builds. Covers initial panel defaults, divider, stable revealed preview geometry, fullscreen, manual editing focus, no loading flash during edits, preserved closed tools, laptop/phone layouts, blocked-font fallback and reduced-motion page entry.
- Added a conformance regression for default-open AppShell at a narrow measured container before a ResizeObserver callback.
- Visual inspection: desktop, laptop, phone, light/dark Home, Library and Elements. Compact capability links at narrower workspace widths avoid tall wrapped cards.

Release: [PR35](https://github.com/ayokaayo/dna/pull/35). Vercel branch previews require authentication for the sandbox document (302); the public production canvas is served directly (200). Production visual verification belongs to the release step.

Local evidence: `/tmp/dna-studio-brand`, `/tmp/dna-studio-evidence`, `/tmp/dna-home-packaged`.

## Claude companion

Actual local Claude CLI, requested model `fable`, read-only Read/Glob/Grep, no MCP servers, no persistent session. Plan review highlighted font readiness ordering, final fit before paint, expected browser-test updates and mobile first-paint measurement. Those were addressed. The initial review overlapped active edits, so its partial-state missing-ready-attribute observation was checked against the completed implementation; `data-ready` and initial inertness are present. A final complete-file review was requested separately.

Final complete-file review: **Approved for release**, actual model `claude-fable-5-1`, with no blocking findings. The reviewer noted that an invalid workspace rejected inside the iframe would not reveal its error banner; this path is unreachable with the current validated parent inputs. Recreating the shell observer per assistant render is a small existing lifecycle cost, now including one pre-paint layout read. Both the blocked-font and laptop checks subsequently passed.

Miguel then requested centred, stacked Home copy, the slower animated logo above it, lightly tinted category links with icons, and the DNA mark in place of assistant speech bubbles. Those visual refinements reuse `DnaSignatureMark` (11-second loop, static with reduced motion), the existing book/grid/check icons, and the DNA mark consistently in web/native TopNav and studio assistant entry points. The follow-up Fable review also **approved** the refinement, with no blocking issues. Its semantic suggestion was applied: the capability links are a named `nav` landmark. The full CI, brand suite (including 11s signature and reduced motion), layout suite and workspace browser suite passed again.

Hosted assistant credentials are unchanged. Public AI responses still require the server-side provider configuration described in `docs/deploy.md`; library, manual canvas, local commands and checks work without it.

Final user copy/layout refinement: “Your design system. Ready to build.”; category links above the halo-framed main CTA; persistent copyright/site footer; smaller monospaced composer hint. The halo is the kit utility already used by PromptInput, with token-based spacing.

Fullscreen follow-up: reproduced the hidden menus with a failing browser assertion (theme listbox outside fullscreen). Canvas now scopes React Aria portals to the fullscreen root using the installed-version provider. The layout suite passes theme and screen selection in fullscreen; the whole local CI passes. Added shared mobile/monitor icons in contracts and web/native maps.

The fullscreen/copy/footer follow-up was approved by Claude Fable with no release blockers. Its suggestion to use a react-aria-components provider re-export was not applicable to the installed declarations; the studio keeps a direct dependency pinned to the same react-aria version the kit resolves.

Latest showcase refinement: Miguel retained “A design system you can talk to.”; the final second line is “Describe it. Build it. Ship it.”, following Miguel’s request to include delivery/export. Supporting copy explicitly names exporting themes and screens. Home now pairs desktop and mobile above the expanded container breakpoint. Mobile fits a fixed portrait viewport and scrolls internally, verified in the layout test, while desktop fits the complete screen. Frame titles are distinct; the second frame mounts only after width measurement. Sidebar peek and manual expand/collapse animate; route/search changes settle the outer width before paint. Canvas controls are grouped as History, Preview display and Canvas view, with consistent secondary styling.

The paired-preview/sidebar/toolbar implementation was also approved by the actual Claude Fable companion, with no correctness or accessibility blockers. Local typecheck/lint, build, brand/accessibility, workspace mechanics and packaged layout suites passed. The final shipping/export wording is Miguel’s subsequent copy refinement.
