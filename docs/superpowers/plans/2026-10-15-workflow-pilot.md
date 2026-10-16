# Workspace workflow implementation plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Finish the pilot's missing form, failure/recovery and reviewed structural change, then collect real-phone and first-time-user evidence.

**Architecture:** Extend the existing disposable Meridian JSX app with a settings route. Keep application state and a deterministic asynchronous demo service in app code. Use existing DNA components and validator; do not build a spec runtime, binding language, backend or MCP adapter.

**Tech stack:** Existing React, TypeScript, Vitest, DNA and repository Playwright tooling; no new external dependencies.

**Spec:** `docs/handoff.md` direction review milestone 3, user-approved next workflow, and `apps/prototype/SPEC-GAPS.md` forms/async/structural gaps.

## Constraints

- Workspace name, URL slug and access policy must be editable and saveable. A semantic form with noValidate supports Enter; fields have labels and field-specific errors.
- Use DNA components and token props. Typography, backgrounds and meaningful UI graphics only; no invented logo or scattered decorations.
- All saves are explicitly simulated. Reserved slugs trigger rejection; facilitator controls (behind ?demo=1) arm a one-shot connection failure. No real remote workspace is modified.
- Preserve drafts and saved settings when switching routes within this session. Reload resets the disposable pilot; label this scope. Do not add storage/security promises.
- Use read-only text fields and disable the access group during a pending save; lock discard and demo controls, guard duplicate submission synchronously, preserve all draft values on rejection, and retry the same values. Discard resets the form to the last saved values. Editing clears that field’s error. Keep the keyed form in a stable React position when the summary is inserted. Complete saves across route navigation; ignore late results only after full application teardown/reset. Retry always reads the current draft.
- Propose one concrete structural change: add a read-only workspace summary card above the form. The scripted Assistant proposes it via the existing request path. Its actual runtime before/after JSON specs are validated; DiffReview shows the exact added node. Reject keeps the existing structure, accept renders the validated candidate, undo restores the baseline. No generalized patch engine or event bindings.
- A narrow spec fragment for that region is legitimate evidence of one structural change, not proof that the whole live form is a JSON runtime. Summary content must derive from saved settings, never unsaved edits.
- Automated phone-sized Chromium is preliminary evidence only. Real-phone and unfamiliar-person completion remain explicit gates until someone actually runs them.

## Review focus

1. Enter/double activation while pending must produce one request.
2. Validation/rejection must focus the relevant field and retain unrelated edits.
3. Navigation during pending work must neither lose the draft nor apply a stale result.
4. Accept/reject/undo must change real rendered structure, without corrupting form values.
5. Long names/slugs, narrow viewports, dark mode and keyboard access must remain usable.

## Tasks

- [x] **1. State and save service.** Create `apps/prototype/src/settings.ts` and `test/settings.test.ts`. Model draft/saved values, validation errors and idle/pending/error/success states; test whitespace, invalid slug, reserved URL, network failure then retry, duplicate requests, edits/discard and stale completion. Use a small external controller with useSyncExternalStore, avoiding changes to the existing release reducer. Run the tests failing first, then implement.
- [x] **2. Live settings form.** Add `src/screens/Settings.tsx`, wire `router.ts`/`App.tsx`, and keep the settings state above route content. Use TextField, RadioGroup, Button, Banner, Section and Stack. Existing inputs are uncontrolled: remount the form only on explicit discard/reset, never on pending/error transitions; onChange captures drafts. Semantic form wrapper owns submit and focus, not styling. Confirm pending, field errors, retained edits, success and discard through browser interactions.
- [x] **3. Reviewed structure.** Add a bounded summary proposal module for empty/summary runtime specs, validate with `@dna/contracts` (add a workspace dependency). Generate DiffReview lines from the candidate node instead of hand-writing a divergent diff. Test candidate validation and reject/accept/undo; render only validated specs with `renderSpec`. Keep decisions and settings data separate.
- [x] **4. Workflow verification.** Add a reproducible browser checker alongside the prototype. Exercise actual keyboard submission, pending guard, reserved URL, failure/retry, discard, route return, structural decisions, dark mode and narrow layout; inspect screenshots and check axe. Re-run the existing release tests, app typecheck/build, then repository required checks.
- [x] **5. Evidence and handoff.** Save Claude's plan review with dispositions and review boundaries. Document reproducible demo instructions, measured checks and a short stranger/real-phone task. Serve on the LAN for the phone check if no attached device is available. Record the human/device gates as pending, never replace them with viewport screenshots. Update handoff and SPEC-GAPS with observed findings; commit locally without publication.

## Preflight review

Claude Opus review completed; all four required revisions accepted. See docs/reviews/2026-10-15-claude-workflow-plan.md. Particular questions: Is the bounded structural region meaningful enough for this milestone? Is session-only state appropriate for this disposable pilot? Are any requirements accidentally turning evidence gathering into framework development?

## Execution ledger

- Preflight: settings controller supplies draft/saved state to the form and summary; the summary decision is separate from saved data. React subscribes above route content, so navigation preserves in-flight requests. Claude's four required revisions incorporated before production implementation.
- Task 1: added seven domain tests before the module (initial run failed on missing module), implemented the controller; seven new tests plus four existing release tests passed. Pending guard, server rejection, one-shot failure, retry, discard, bounds and obsolete-result rejection covered.
- Tasks 2–3: added structural and route tests before wiring (initial run failed on missing module); all 15 app tests passed. Real candidate validation has a negative test; generated lines use the same node as rendering. No generic patch engine added. JSX host owns the behavior.
- Dependency ruling: `pnpm add --offline` attempted transitive metadata resolution unavailable in the local registry cache. Added only the existing workspace contract link and corresponding importer entry; `pnpm install --frozen-lockfile --offline --ignore-scripts` passed with no external dependency change.
- Task 4: browser checker passes 1440px and 390px in light/dark. It exercises Tab/Space/Enter, validation correction, pending submission, network failure/current-draft retry, navigation, structural reject/accept/undo, input DOM identity, discard, long content, axe and overflow. All four runs have zero reported axe violations/browser errors/horizontal main overflow.
- Checker corrections: React Aria's radio uses a visually hidden input, so exercise Space rather than clicking that input. Banner's spoken Error prefix makes an exact visible-text locator inappropriate; use its alert role. Wait for the assistant sheet to become hidden before axe: an initial mobile run sampled its exit animation and reported transient contrast failures. No production contrast change was needed.
- Required checks so far: repository tests 11/11 tasks (10 cached), typecheck 10/10 (9 cached), lint clean; app production build passes with its existing large-bundle warning. Final checks follow Claude implementation feedback.
- Human/device gate scripts recorded before any claimed run. Neither physical phone nor unfamiliar-person session has happened. Current milestone status: built, gates pending.

- Claude implementation review: no blockers; four important findings addressed in one correction pass. Invalid candidates now produce a baseline plus visible refusal instead of throwing. Release reset preserves the request. Desktop View settings restores focus. Demo save counts and off-route failure checks now pin the missing browser evidence. New chat intentionally preserves applied structure and saved data; re-opening the request shows the current decision.
- Regression evidence: failing tests reproduced invalid-candidate throw, request removal and absent counter; a browser assertion reproduced lost desktop focus. After fixes, 17 app tests pass. Checker required a correct HTML-entity expectation in the SSR test; no production text change was needed.
- Expanded browser audit found one real transient dependency issue: focused pending-button announcements keep aria-labelledby references after route unmount for seven seconds. Local installed source confirms the cause. Ruling: record this minor dependency lifecycle finding, do not mutate the library's DOM or use private APIs; resolve it before screen-reader claims. Both audit states preserve exact findings in the results. Other axe violations remain fatal.
- Final verification: repository tests 11/11 tasks (10 cached), typecheck 10/10 (9 cached), lint clean, app build passes (existing ~1.25MB bundle warning). All four functional browser runs pass, including 1-request assertions for repeated Enter/double click, off-route success/rejection/network failure, desktop focus, invalid-field focus, accepted/undo input identity, New chat/reopen and long inputs. Final recorded results include the narrowly identified dependency finding; no clean-a11y claim.
- Task 5 complete: reviews/dispositions, measured results, handoff and human/device task scripts saved. No physical-phone or unfamiliar-person result fabricated. Local implementation complete; larger milestone remains built/gates pending.
