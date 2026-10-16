# Claude workflow implementation review

Actual Claude CLI, Opus, read-only review of the initial uncommitted implementation. Reviewer executed no checks. The changes below were made after this review; no second reviewer pass is claimed.

I read every file you listed, including the untracked ones, plus the DNA components they depend on (`TextField`, `RadioGroup`, `FieldFoot`, `DiffReview`, `Button`, `AssistantPanel`, `AppShell`, `renderSpec`, `validateScreen`, Card and Text contracts). I ran nothing: no tests, no typecheck, no browser. The 15 passing tests and the browser results are your claims, not something I checked.

## Blockers

None. Every must-fix from the plan review is implemented: the store lives above routes and only teardown cancels a save, retry reads the current draft, the form uses `noValidate`, text fields go read-only while saving, invalid fields get focus, the Assistant raises the request, the runtime instance is validated, and the form stays in the same place in the tree.

## Important

**1. A candidate that fails validation crashes the whole app instead of being refused.**
- `summaryRegion` throws (`settings-summary.ts:28`). It's called during render in `Settings.tsx:27`, and through `summaryLines` in `WorkspaceSummaryRequest.tsx:12`.
- There's no error boundary in the app or `@dna/web`. In React 19 that unmounts the whole tree, so the person sees a blank page.
- The unit test only proves the function throws, not that the UI refuses the candidate.
- In practice it can't fire with today's inputs: the Card title is fixed and Text accepts any string. So the 80-character name limit isn't enforced by the "summary contract", despite what the test name says at `settings.test.ts:88`.
- **Fix:** add a non-throwing variant that returns `{ spec, issues }`. When there are issues, Settings renders the baseline and the request shows a danger Banner in place of the diff, with Accept unavailable. Add one test for that.

**2. The request card and its decision live in different stores, so they fall out of step.**
- The decision is in the settings store (`settings.ts:12,45`). The request card is a turn in the release reducer.
- `flowReset` strips every ask except suggestions (`state.ts:139`), and that includes `workspace-summary`.
- **Reproduce:** accept the summary, then "Draft the 2.5 release". The request card disappears from the chat, but the accepted card stays on Settings with nothing in the chat to undo it.
- New chat does the same. Pressing "Ask for a summary" again then creates a fresh request whose text says "I can add a card…" while it already shows **Accepted**.
- **Fix:** exclude `workspace-summary` in `flowReset`'s filter. For New chat, either leave it as is and record it, or set the decision back to `pending` in `newChat`. Pick one and document it.

**3. On desktop, "View settings" loses keyboard focus and closes the panel.**
- `assistant?.setOpen(false)` (`WorkspaceSummaryRequest.tsx:15`) unmounts the docked panel (`AppShell.tsx:80`) while its button has focus, so focus falls to `body`.
- On a phone it's fine: the React Aria modal returns focus to "Ask for a summary".
- On desktop it also closes a panel the person may still want open.
- **Fix:** after closing, move focus to the summary card or the page heading, for example using `[data-workspace-summary]` with `tabIndex={-1}`. `useAssistant()` doesn't report whether the assistant is a sheet, so it can't simply skip closing on desktop.

**4. The browser checker doesn't measure the two things it's meant to prove.**
- **One request per submit:** `check-workflow.mjs:41` presses Enter while saving but never counts requests. Pointer double-clicks on Save aren't tried either. The only evidence for "one request" (review focus #1) is the unit test at `settings.test.ts:49-62`.
- **Fix:** expose a counter for the service in demo mode, for example `window.__saveCount`, and assert its value.
- **Navigation:** route-away is only tested when the save succeeds (`:56-59`). Nothing covers a rejection or connection failure finishing while the person is on another route, which is where focus-on-mount and the Banner come into play (see Minor).

## Minor

- **Radio group while saving.** `RadioGroup isDisabled={pending}` (`Settings.tsx:40`) was the plan review's fallback option, but focus isn't restored afterwards. If Enter on a focused radio submits the form (Chromium may do this; I haven't verified it), focus drops to `body`. Disabling is still right, because the field is uncontrolled and the store ignores edits while saving. **Fix:** remember `document.activeElement` when the form is submitted and refocus it when saving ends if focus is on `body`.
- **Possible unexplained "invalid" state.** `isRequired` is passed through without choosing a validation mode, so React Aria uses native validation. It may mark an emptied name field `aria-invalid` on blur with no DNA message shown. `noValidate` stops it blocking submission, but a screen reader could hear "invalid" with no explanation. I haven't verified this. **Check:** clear the name, press Tab, inspect `aria-invalid`.
- **Connection-failure banner disappears on the first keystroke.** `edit` sets `failure: null` (`settings.ts:38`), so the banner and the "Retry save" label go away as soon as the person types. Defensible, but the checker never asserts the "Retry save" label.
- **Returning to the page after a failure.**
  - The focus effect moves focus to the first invalid field every time Settings opens while in error (`Settings.tsx:15-20`). That's probably what you want; just note it.
  - A `role="alert"` Banner that is already on the page when the screen opens usually isn't announced.
- **The "You have unsaved changes." live region speaks on the first keystroke** of every edit cycle. Polite, but chatty.
- **The URL in the card uses `truncate: "end"`.** The Text contract recommends `middle` for paths (`settings-summary.ts:17`). The full text isn't available to sighted users at 390px.
- **Names are saved untrimmed.** `"  Studio  "` passes validation and is saved and shown with the spaces.
- **Diff accuracy.**
  - The added lines are exactly `JSON.stringify(node)`, as the plan requires.
  - The context lines are hand-written, not derived from `baseline`.
  - The file path `settings-summary.json` names a file that doesn't exist. The plan's "JSON fixtures" weren't created; everything is in TypeScript.
  - `summaryLines` has no test. Add one asserting the `add` lines joined equal `JSON.stringify(candidate.root.slots.default[0], null, 2)`.
- **The baseline never goes through `renderSpec`.** It's an empty `<div hidden>` (`Settings.tsx:27`). That's equivalent in what you see, but "rendered = accepted ? candidate : baseline" is only nominal.
- **`proposeSummary` doesn't check `busy`** (`store.tsx:77`). Mid-release, the summary turns get inserted into the streaming sequence. Pressing "Ask" again just opens the assistant without scrolling to the existing request.
- **Reproducing the checker.** It defaults to `127.0.0.1:4304`, but the Vite config sets no port and there's no package script. Document the serve command in Task 5.
- **Missing unit tests:** editing one field keeps the *other* field's error, and `failNextSave` is ignored while a save is pending.

## Where the evidence stops

- I executed nothing. All results, including the "desktop light passed" result, are yours.
- **axe** runs once per mode, at the final success-plus-accepted state. It doesn't cover field errors, the danger Banner, or the assistant sheet open on a phone.
- **Overflow** is checked only on `main`'s `scrollWidth`, and truncation hides overflow by design.
- **Screenshots** have to be inspected by a person. I haven't seen them.
- **Not exercised in the browser:** cancelling on full teardown (unit-tested only), rejection or failure finishing while away, Enter on a radio while saving, and React Aria native-validation side effects.
- **Phone:** viewport Chromium isn't a real phone. The real-phone and stranger gates remain unrun, so the milestone stays "built, gates pending".

## Verified dispositions

- Important 1: reproduced throwing validation in a failing test; replaced it with a non-throwing result. Invalid candidates select the empty baseline; the request renders a danger Banner and no DiffReview/Accept controls. An SSR component test checks the refusal state.
- Important 2: reproduced flowReset deleting the workspace request; now release resets preserve it. New chat intentionally clears the conversation but keeps applied workspace structure, like saved settings. Ask for a summary reopens a request reflecting the existing decision, with accurate copy. This choice is documented and tested in the browser.
- Important 3: reproduced desktop focus falling to body in the browser; View settings now focuses the settings form after closing the docked panel. On a phone, React Aria restores the sheet trigger. The form has a programmatic focus target.
- Important 4: facilitator controls now show a real simulated-save counter. Browser checks assert one request after repeated Enter and one after a double click, and cover network failure and URL rejection completing while away from Settings.
- Cheap minors: corrected misleading test name (name/slug limits belong to the app), tested generated diff against the inserted node, tested retaining another field's error and locking failure injection while pending, labelled the JSON region as in memory, and render the actual validated baseline. Native required-field blur was checked in Chromium: no unexplained aria-invalid before app submission.
- Scope choices: names are preserved exactly as entered; blank-only names are rejected. End truncation is deliberate for this bounded summary; full values remain editable in the form. The release assistant remains scripted. A long diff and re-opening an existing conversation request are usability questions for the unfamiliar-person gate, not grounds to invent a runtime.
- Evidence remains author-run, Chromium only. Real phone, screen reader and unfamiliar-person gates remain open.

## Additional dependency finding

The strengthened pointer-submit/navigation case exposed a React Aria live-announcer lifecycle issue. Installed react-aria-components 1.21.1 announces a focused pending button by aria-labelledby; react-aria 3.52.1 keeps that announcement for 7 seconds. If routing unmounts the button, the temporary role=img announcement points to a missing ID, producing axe role-img-alt. This is an actual transient accessibility finding, not the earlier animation sampling issue.

The checker records the exact violation and narrowly recognizes only a detached reference inside data-live-announcer. All other violations still fail the run; both open-review and final settings checks record this same narrowly identified finding. No DOM surgery, private announcer API, dependency patch or silent exclusion was introduced. Follow up in the dependency/component layer with a focused reproduction before making screen-reader completion claims. The workflow's save/counter/navigation behavior is separately asserted.
