# Studio portfolio polish — 2026-10-16

The user requested the original DNA mark and Find search, a two-line assistant introduction, portfolio sage accents separate from Zero, clearer non-white catalog backdrops, and DNA loading/thinking motion.

Implemented with generated theme parameters sourced from the folio sage (`folio/app/globals.css`, master `#338467`). Portal navigation, actions and focus use the accent; Zero specimens and reference content retain their own tokens and the canvas remains iframe-isolated. Catalog backdrops are a quiet sage-grey; Stack/Grid thumbnails fit their frames. Global search includes every component and Library reference, works by keyboard and in the navigation drawer, and ignores inert specimen shortcuts.

The default DNA loading mark is restored in chat and initial preview loading. Reduced-motion screenshot inspection found that the kit's universal `transform: none !important` also removed static SVG geometry and preview fitting. The rule now suppresses press transforms specifically, retaining short fades, static icon geometry and layout fitting.

Actual companion: `claude-fable-5-1`. Implementation review **APPROVE** with three non-blocking follow-ups (`/tmp/dna-brand-review.json`): scope portal overrides away from Zero specimens, consolidate thumbnail background declarations, and cover the optional TopNav brand icon's accessible name. All addressed. Focused follow-up **APPROVE** from actual `claude-fable-5-1` (`/tmp/dna-brand-fix-review.json`), confirming all corrections and the reduced-motion fix; no blocking findings.

Evidence:
- `dna theme check apps/studio/src/portfolio.theme.json --json`: all 46 light/dark text-role contrast checks pass (`/tmp/dna-portfolio-contrast.json`).
- Final repository CI passed: build, typecheck, lint, all tests and 6/6 screen validations (`/tmp/dna-brand-ci.log`).
- Packaged brand/browser checks: `/tmp/dna-brand-built.log`; home and dark-library axe, global keyboard search, component navigation, neutral token isolation, two-line chat description, custom loading/still fallback, phone navigation and reduced-motion preview fitting.
- Packaged existing regressions: `/tmp/dna-polish-built-browser.log` and `/tmp/dna-polish-built-layout.log`; editing, sandbox/revision flows, all component routes, responsive layout and retained drafts.
- Screenshots inspected: `/tmp/dna-brand-built/`.

No paid assistant generation was needed for the UI checks; assistant requests are mocked. The actual local Claude subscription is used for companion reviews. Existing Vercel deployment block remains outside these UI fixes.
