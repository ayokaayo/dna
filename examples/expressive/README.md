# Expressive vocabulary comparison

Four JSON specs exercise the new vocabulary across Zero, Punch and Orbit, in light and dark:

- `onboarding.json`: coded workspace illustration, a recurring motif and a decorated avatar.
- `files.json`: a clearly labelled document-cover illustration and rich file/person cells.
- `empty.json`: avatar decoration versus named presence, plus an illustrated empty state.
- `research.json`: a different editorial composition from [a text brief](brief.md), using contracts/code references rather than a target image. Authored by the implementing agent; not an independent agent benchmark.

The generated comparison is served locally at **http://127.0.0.1:4302/**. Each card links to the live paired preview, the screenshot and a full-height native capture. Native previews use React Native Web. The paired phone frame is 390 × 844; full native captures expand its height so longer content remains inspectable. These do not substitute for a device check.

## Reproduce

From the repository root:

```sh
pnpm --filter @dna/web build
pnpm exec dna catalog --out dna-catalog
pnpm exec dna validate examples/expressive/{onboarding,files,empty,research}.json --json
node --import tsx examples/expressive/build.mjs --capture
node --import tsx examples/expressive/check.mjs
python3 -m http.server 4302 --bind 127.0.0.1 --directory examples/expressive/generated
```

Capture/check commands require Chrome and permission to launch it. Without `--capture`, the builder only writes HTML, the report spec and theme checks. `--capture=files` captures only that screen while rebuilding all HTML. Generated assets are ignored by Git; rebuild them from these sources.

## Results, 2026-10-15

- Four new contracts: Illustration, Motif, DocumentCover and Image. Catalog now contains 66 entries, each with repository-relative contract and renderer references.
- 24 paired screenshots inspected, covering every example/theme/mode; 24 additional full-height native captures. The artwork changes palette, corners and strokes through theme tokens, with shared geometry and no per-theme source branches.
- Browser checks passed for all 24 web previews: no WCAG A/AA violations reported by axe, no page errors, readable rich row heights and no inherited figure margins. Long unbroken cover content also passed overflow checks at a 240px web container and 320px native frame. This is automated coverage, not a complete accessibility audit. Report smoke check: all 24 images and 72 links loaded, no page errors.
- Repository `pnpm test`: 11/11 tasks passed (9 executed, 2 cached); web 488 tests and native 434 tests. Full `pnpm typecheck`: 10/10 tasks executed and passed. `pnpm lint` passed. Four new and six existing screen specs validate.
- Native tests retain pre-existing React act warnings in animated navigation/brand components. No new failures were waived.
- Independent code review found empty visual-slot fallback and disabled native rich-row text issues. Both were reproduced in tests and fixed. Browser inspection additionally caught rich-column squeezing and default figure margins; browser regressions reproduce and verify both fixes.

The source of truth is documented in [the vocabulary guide](../../docs/expressive-vocabulary.md). Artwork is decorative and deterministic. DocumentCover does not render PDF contents; real product media comes from the application. Buttons in these layout specs are illustrative.

## Findings

The narrow vocabulary was an actionable limitation: new contracts unlock expressive compositions without raw styling in specs or generated assets. The same visual recipes retain their identity across themes and renderers. Rich table cells also solve a functional composition gap by keeping people and file metadata together.

This establishes rendering and validation capability. It does not yet establish whether a fresh agent consistently chooses good compositions. A separately run, instruction-only agent benchmark remains the appropriate evidence for that claim.

The earlier theme study remains intact. Resume its controlled density comparison, consume an exported theme in another example, and record the short walkthrough after reviewing this detour.
