# Studio refinement — 2026-10-16

User feedback: pale sage chrome too bright, heavy home-card hover, incorrectly sized/blank library samples, black DNA header with “Design-Native Agent”, and an actual light-background inline search rather than a modal launcher.

Changes:
- Neutral navigation/icon wells, quiet neutral hover feedback that preserves the card fill, and neutral header identity. Sage primary actions/focus and subdued library sample backdrops remain.
- Inline sidebar search over pages and components. Results are real navigation links split into contract-sized groups; no popup. Escape clears, Enter chooses the first match, selection restores navigation and focuses the destination heading. Empty/no-match submission leaves the phone drawer open.
- `CatalogPreview.tsx` gives components suitable logical widths, measures their content, and scales only to fit. This fixes zero-width Image, one-column Grid and indiscriminate shrinking/clipping. Compact valid examples are used for Stack/Grid/Divider; lg token size for Icon/Spinner. Skeleton sits on a canvas-toned Surface for visibility. The Image contract deliberately uses an unavailable URI; its error state is now visible rather than a collapsed frame.

Actual `claude-fable-5-1` review **APPROVE** (`/tmp/dna-refinement-review.json`) with two nonblocking keyboard findings: no-match Enter closed the drawer, and successful Enter lost focus after remounting the input. Both addressed and added to the browser regression. The Library search alias was also added.

Validation:
- Repository build/typecheck/lint/tests and all six screen validations passed (`/tmp/dna-refinement-ci.log`).
- After the SearchBar submit adjustment: web tests 491 passed (`/tmp/dna-refinement-web.log`), studio typecheck/lint/build passed.
- Packaged layout/manual-editing and existing mechanics suites passed (`/tmp/dna-refinement-layout.log`, `/tmp/dna-refinement-mechanics.log`).
- Final brand/inline-search regression: `/tmp/dna-refinement-brand-final.log`; keyboard search, no matches, clearing, destination focus, phone drawer submit behavior, all 65 specimens within their desktop/phone frames, real Grid columns, visible Image frame, Zero isolation, light/dark axe, custom thinking/reduced motion.
- Inspected screenshots in `/tmp/dna-refinement-built/`, including Home hover, media/form/region specimens and phone catalog.

Provider requests in UI checks are mocked. Actual Claude subscription was used for the companion review. Production publication remains blocked by the existing Vercel deployment issue.
