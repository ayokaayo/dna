# Expressive vocabulary comparison

Five JSON specs exercise the new vocabulary across Zero, Punch and Orbit, in light and dark:

- `onboarding.json`: coded workspace sketch, a text wordmark and a typographic avatar.
- `files.json`: a clearly labelled document-cover illustration and rich file/person cells.
- `empty.json`: typographic initials and named presence, plus an illustrated empty state.
- `research.json`: an editorial composition from [a text brief](brief.md), authored by the implementing agent.
- `consumer-research.json`: a separate fresh-context agent composed this from text and catalog only, passing validation on its first try. The implementing agent subsequently removed ornaments and migrated its cover to the revised contracts. This is one smoke test, not a success-rate benchmark.

The generated comparison is served locally at **http://127.0.0.1:4302/**. Each card links to the live paired preview, the screenshot and a full-height native capture. Native previews use React Native Web. The paired phone frame is 390 × 844; full native captures expand its height so longer content remains inspectable. These do not substitute for a device check.

## Reproduce

From the repository root:

```sh
pnpm --filter @dna/web build
pnpm exec dna catalog --out dna-catalog
pnpm exec dna validate examples/expressive/{onboarding,files,empty,research,consumer-research}.json --json
node --import tsx examples/expressive/build.mjs --capture
node --import tsx examples/expressive/check.mjs
python3 -m http.server 4302 --bind 127.0.0.1 --directory examples/expressive/generated
```

Capture/check commands require Chrome and permission to launch it. Without `--capture`, the builder only writes HTML, the report spec and theme checks. `--capture=files` captures only that screen while rebuilding all HTML. Generated assets are ignored by Git; rebuild them from these sources.

## Results, 2026-10-15

- Three new contracts: Illustration, DocumentCover and Image. Catalog now contains 65 entries, each with repository-relative contract and renderer references.
- 30 paired screenshots generated across every example/theme/mode; representative compositions visually inspected; 30 additional full-height native captures. The artwork changes palette, corners and strokes through theme tokens, with shared geometry and no per-theme source branches.
- Browser checks passed for all 30 web previews: no WCAG A/AA violations reported by axe, no page errors, readable rich row heights and no inherited figure margins. Long unbroken cover content also passed overflow checks at a 240px web container and 320px native frame. This is automated coverage, not a complete accessibility audit. Report smoke check: all 30 images and 90 links loaded, no page errors.
- Repository `pnpm test`: 11/11 tasks passed (5 executed, 6 cached); web 486 tests and native 430 tests. Full `pnpm typecheck`: 10/10 tasks passed (8 executed, 2 cached). `pnpm lint` passed. Five new and six existing screen specs validate.
- Native tests retain pre-existing React act warnings in animated navigation/brand components. No new failures were waived.
- Independent code review found empty visual-slot fallback and disabled native rich-row text issues. Both were reproduced in tests and fixed. Conditional JSX `visual={false}` also retains the default icon, verified on both renderers. Browser inspection additionally caught rich-column squeezing and default figure margins; browser regressions reproduce and verify both fixes.

The source of truth is documented in [the vocabulary guide](../../docs/expressive-vocabulary.md). Artwork is decorative and deterministic. DocumentCover does not render PDF contents; real product media comes from the application. Buttons in these layout specs are illustrative.

## Visual direction after review

The user rejected invented logo symbols and repeated loose decoration. Removed Motif, Illustration.motif and Avatar.decoration from the unreleased vocabulary and stripped embedded ornaments from scenes. DocumentCover now defaults to typography, with optional wireframe/chart sketches. Contracts reject the old ornamental API, and catalog instructions explicitly favour type, backgrounds and content-relevant diagrams. Named status and meaningful action icons remain.

## Findings

The narrow vocabulary was an actionable limitation: new contracts unlock expressive compositions without raw styling in specs or generated assets. The same visual recipes retain their identity across themes and renderers. Rich table cells also solve a functional composition gap by keeping people and file metadata together.

A fresh-context agent discovered the new visual slots, cover, avatar and rich cells from text and catalog alone, producing a valid composition on its first try. This one smoke test supports discoverability, but does not establish consistent composition quality or an agent-success rate. Its ornament choices preceded the user’s correction; the displayed spec was migrated by the implementing agent afterward. A multi-run instruction-only benchmark remains the appropriate evidence for consistency.

The earlier theme study remains intact. Resume its controlled density comparison, consume an exported theme in another example, and record the short walkthrough after reviewing this detour.
