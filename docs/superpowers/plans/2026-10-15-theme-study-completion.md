# Theme study completion

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Finish the approved density comparison, exported-theme consumption and short recording, while obtaining Claude's review of the completed work.
**Architecture:** Reuse the existing dashboard/form specs and preview tooling for controlled density evidence. A separate React consumer imports only exported CSS/native JSON and DNA components. Browser measurements and screenshots establish what changes; no package publishing or model benchmark reruns.
**Tech Stack:** Existing TypeScript/React, DNA contracts, esbuild and Playwright; no new dependencies.
**Spec:** docs/handoff.md, Open list / Theme study, and user's instruction to resume and ask Claude for review.

## Constraints and review focus

- Orbit density 0.75/1/1.25, all other source parameters and screen specs identical. Record overflow, control heights, text sizing and visible content at fixed dimensions.
- Compact is a density experiment, not an accessibility certification or recommended phone default. Measure actual controls and report limits.
- Consumer must use CLI-exported theme.css/native.json, with no studio/compiler or preview runtime dependency; prove via bundle inputs and resolved values on both renderers.
- Native browser rendering is not a real-device check. Keep original benchmark runs and identity comparison intact.
- Claude reviews pinned c294a23..c810987 read-only. Verify concrete findings before fixing; document limits and deferred items. New evidence is outside that review range.

## Tasks

- [x] 1. Add reproducible density builder/checker and comparison; verify identical specs/parameters except density, measure desktop and phone layout in both modes, inspect screenshots.
- [x] 2. Add standalone export consumer, build from CLI outputs, verify loaded CSS/native colours and dimensions, mode switching and absent compiler imports.
- [x] 3. Record approximately 60 seconds of the identity/density/export story; link artifacts, summarize findings, process Claude review and update handoff.

## Validation

Run each evidence builder and real-browser checker, inspect outputs, run lint and repository tests/typecheck if production code changes. Example changes need real rendered checks, not tests that mirror their source. Rebuild report and verify links. Commit local work; no merge/publish.

## Ledger

Started from c810987, clean working tree. Claude Opus CLI review dispatched with Read/Glob/Grep only; no edits or subagents.

Task 1 complete: 12 density cases pass; only density changes, heading size remains 24px, no horizontal pane overflow or web axe findings. Measurements recorded in examples/themes/study/results.json; representative paired shots inspected. Native frames show initial viewport; full-content images supplied.
Task 2 complete: separate consumer matches CLI-exported light/dark button colours and 36px heights in both renderers, switches mode, edits and cancels a dialog. Browser checker initially asserted before the exit animation completed; fixed to wait for hidden, then passed. Bundle excludes studio/compiler and preview runtime. Root document now shares theme/mode so canvas and portals inherit the exported theme.
Claude review completed: no blockers in c294a23..c810987. Two concrete user-visible rendering defects were reproduced in tests and fixed (decorative fallback loading/error text; disabled rich-row metadata colour). Full suite 11/11 fresh, web 487/native 431/preview 11; typecheck 10/10 (2 cached), lint clean. Ruling: treat these as bounded correctness fixes within the review follow-up, not a new feature phase; cost is a small patch and regression coverage.
Deferred minor: gallery editor does not offer graphic strokes/hard shadows. File-based authoring/export already supports both; add controls when the gallery editor is next in scope.
Review limits: no reviewer-run tests or screenshot inspection; author verified Chromium, no real-device/assistive-tech or cross-browser certification. SSR early image-load lifecycle remains unverified and must be checked before an SSR consumer claim. Export consumer uses local workspace packages, not a fresh external install. Original consumer brief/output now archived, hash verified.
Recording note: first video completed but saveAs ran after browser shutdown; fixed save ordering and reran. Browser plugin reported no connected browser surface, so the local report is supplied as a link instead of claiming it was opened.

Task 3 complete: report and review artifacts built and links checked; silent H.264 walkthrough verified at 59.68 seconds / 1440×900, final report frame visually inspected. Final evidence and handoff saved. No merge or publication.
