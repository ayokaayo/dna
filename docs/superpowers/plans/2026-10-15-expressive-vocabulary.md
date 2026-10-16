# Expressive Vocabulary Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task. The user explicitly requested autonomous completion; no additional approval pause is needed.

**Goal:** Expand the enforced design language with coded artwork and useful rich content.

**Architecture:** Zod contracts own public choices. Shared recipe geometry feeds token-aware SVG adapters, while native/text controls keep their platform semantics. Slots and typed cell data permit composition without raw styling.

**Tech Stack:** TypeScript, Zod, React, React Native, existing react-native-svg, Vitest/Jest, DNA CLI.

**Spec:** `docs/superpowers/specs/2026-10-15-expressive-vocabulary-design.md`

## Global Constraints

- No dependency additions, public publishing, merges, generated bitmap assets, unrestricted styling or document rendering engine.
- Preserve existing defaults and benchmark outputs.
- Screenshots are verification output only.
- Web and native implementations share contracts and token roles.

## Review Focus

- An invalid decorative/status combination must fail before rendering (Task 1).
- A failed image followed by a new source must retry, including avatars (Task 2).
- Long cover titles and compact layouts must grow/wrap without clipping (Tasks 2, 4).
- Sorting person/file cells must compare their text, not object stringification (Task 3).
- Missing visual slots must retain current empty-state appearance (Task 2).

### Task 1: Contracts and shared recipes

Files: `packages/contracts/src/contracts/{illustration,motif,document-cover,image,avatar,card,empty-state,table}.contract.ts`, `src/visuals.ts`, `src/{catalog,index,agents}.ts`, `test/visuals.test.ts`.

- [x] Write validation tests using `validateScreen({version:1,root:{type:"Illustration",props:{recipe:"workspace"}}})`; expect no issues. Test unknown recipe, raw fill, visual slot count/type, avatar status without name, blank image alt and mismatched rich cell kinds.
- [x] Run `pnpm --filter @dna/contracts test`; verify new valid cases fail because capabilities are absent.
- [x] Define public schemas, examples, shared static shapes and token-only role palette. Register/export them. Shared scene shape data uses `rect`, `circle`, `path`, normalized bounds and role names; no text or dynamic URL.
- [x] Run contracts tests/typecheck; inspect generated JSON schemas through the catalog CLI.

### Task 2: Web/native visuals and composition

Files: both renderers' `src/components/{Illustration,Motif,DocumentCover,Image,Avatar,Card,EmptyState}.tsx`, `src/lib/visual.tsx`, `src/{index.ts,spec.tsx}`, `test/visuals.test.tsx`.

- [x] Tests render specs and assert decoration is hidden, covers expose title text and placeholder provenance, visual slots replace empty icons, and invalid props fail consistently.
- [x] Image tests dispatch error, change source, then load; assert fallback/recovery and meaningful accessible names. Avatar tests exercise the same recovery and status label.
- [x] Implement SVG adapters with `preserveAspectRatio`, bounded widths and decorative semantics. Render document text in normal flow. Add image state keyed by source and named fallback text.
- [x] Run both renderer suites and typechecks; use existing conformance tests for every new contract example.

### Task 3: Rich records and guidance

Files: table contracts/renderers; rich-cell tests in each renderer; `docs/expressive-vocabulary.md`, `packages/contracts/src/agents.ts`.

- [x] Tests accept person/file cells only in matching columns and sort names with literal reverse-order fixtures.
- [x] Implement shared textual extraction and accessible rich display, using Avatar and Icon as appropriate. Existing rowAction and selection remain unchanged.
- [x] Document coded-art rules, source references, slot use, actual-media boundaries and known limitations. Verify catalog output exposes new contracts/examples.

### Task 4: Examples, evidence and handoff

Files: `examples/expressive/*.json`, `examples/expressive/{build.mjs,README.md}`, `docs/handoff.md`.

- [x] Read generated component contracts before writing specs. Compose a three-treatment showcase plus an instruction-only fresh brief and resulting spec.
- [x] Validate specs. Build live previews with existing `previewHtml`, capture Zero/Punch/Orbit in both modes and inspect all six paired screenshots.
- [x] Run `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm exec dna validate`; record fresh results, fix regressions.
- [x] Obtain the executing-plans final independent review; address material findings, rerun affected checks.
- [x] Record limitations and preserved earlier work in handoff; leave local committed work and a reproducible browser report.

## User correction after visual review

The user rejected loose ornaments and invented logo symbols. Remove the unreleased Motif API, illustration motif prop and avatar decoration prop, including embedded artwork. Default covers to typography with optional UI wireframe or chart sketches. Update catalog instructions, examples and evidence; retain meaningful action/status icons. The original implementation ledger below records the first pass; the follow-up verification supersedes its counts.

## Execution ledger

Planning complete. Scope ruling: include media and typed person/file cells because they were part of the accepted richer-content direction; defer additional row-menu APIs, which are not needed to demonstrate the new vocabulary.


Task 1: complete — six new contract tests first failed for absent capabilities, then all 38 contract tests passed. Generated catalog exposes 66 components.
Task 2: complete — web/native visual tests first failed; implementations passed, then full conformance passed. Fixed missing Tailwind zero-position utilities to use the existing `none` token after the CSS conformance tests caught them.
Task 3: complete — typed cells, named metadata, sort-by-label, disabled native text and source references delivered. Existing action model preserved.
Task 4: complete — all four examples valid, 24 paired screenshots inspected and 24 full-height native captures generated. Long-content web/native layout checked. Report smoke check: 24 images, 72 links, no missing assets or page errors.

Final review: independent fresh-context reviewer reported two findings. Empty visual arrays now retain the default icon (web and native RED→GREEN); native disabled rich rows now use disabled text colours (RED→GREEN). Browser regressions caught and fixed collapsed rich-column widths and inherited figure margins (RED→GREEN). No deferred minor code findings.
Final ruling: real-device and assistive technology review remain outside available evidence; native tests and native-web captures are reported explicitly. The reviewer's pending browser/suite evidence was completed by the implementing agent. No independent model composition benchmark is claimed; the new brief is a transfer example.
Final verification: pnpm test 11/11 tasks (2 cached), web 488 and native 434 tests; pnpm typecheck 10/10 fresh; lint clean; six existing and four new specs valid; 25 browser checks passed. Existing act warnings persist in unrelated animated native components. Logs: /private/tmp/dna-expressive-*.log. Local branch only; no publication or merge.


Follow-up after user visual review: removed Motif and ornamental props/geometry from both renderers and catalog, replaced abstract cover variants with typography/wireframe/chart, and updated all current instructions and examples. Contract rejection tests and default typography rendering test failed against the old implementation, then passed. Conditional JSX false visual fallback also reproduced and fixed on both renderers. A native JSX edit error was caught by the full suite/typecheck and fixed before final verification.

Fresh-context consumer: first spec validated without issues using only the text brief and catalog, no reference images or existing examples. Saved as consumer-research.json after explicitly documented migration to the user's revised ornamental restrictions. One smoke test only, no consistency/success-rate claim.

Superseding verification: 65 catalog entries; five new and six existing specs valid. Full tests 11/11 tasks (6 cached), web 486/native 430; typecheck 10/10 (2 cached), lint clean. Regenerated 30 paired screenshots and 30 full-height native previews; representative web/native compositions inspected across the three themes. All 31 browser checks passed; report smoke check 30 images/90 links, no failures. Existing native act warnings remain. Earlier theme study preserved; local branch only.
