# Claude workflow plan review

Actual Claude CLI, Opus, read-only preflight on the uncommitted plan and source at 55f4d1a. No tests or browser checks run by the reviewer.

I've finished reading the plan, the handoff, SPEC-GAPS, the app shell and the relevant DNA sources. Here is the review.

# Workflow pilot plan: read-only review

**Verdict: the direction is right, but the plan needs revising before implementation.** The scope follows the agreed order: evidence first, with no runtime, binding language, backend or MCP (`handoff.md:83`). Four must-fix items are under-specified and would each cause a redo or produce misleading evidence. None of them is a reason to widen scope. I ran no tools other than Read/Glob/Grep, so nothing below has been executed or tested.

## Must-fix

**1. Pending save plus navigation: the plan contradicts itself.**
- Task 2 keeps settings state above the route content. Constraint L19 says to "ignore late results after unmount/reset". If the controller lives above the routes, leaving the page doesn't unmount it. Throwing away a result there would leave the UI out of step with the "server", which really did save.
- **Revision:** a save that is in flight finishes and is applied wherever the person is. On return they see the outcome: the saved values, or the failure banner with the draft intact. "Stale" then means only a full pilot reset, handled with a generation token.
- Say that Discard and the demo outcome controls are locked while a save is pending.
- Retry submits the *current* draft. It is just Save again, never a cached request. After a failure the draft may be edited before retrying, and replaying old values would hide that.

**2. Native form validation versus DNA field messages.**
- `TextField` and `RadioGroup` pass `isRequired` and `isInvalid` straight to React Aria (`packages/web/src/components/TextField.tsx:42-45`, `RadioGroup.tsx:19-21`) and don't expose `validationBehavior`.
- With React Aria's default native validation, `isRequired` can produce browser validation bubbles. A field marked `isInvalid` (for example "reserved URL") may set a custom validity that blocks the next submit before `onSubmit` runs. I haven't verified this against the installed version, so it's a risk to check first.
- **Revision:**
  - Use `<form noValidate onSubmit>`.
  - All validation is owned by the app and shown through `message: {tone: "error"}`.
  - Editing a field clears that field's server error.
  - Add a test: after a reserved-URL rejection, change the slug and press Enter, and exactly one request goes out.

**3. Locking edits must not throw away keyboard focus.**
- `isDisabled` on the field the person just pressed Enter in drops focus to `body`.
- `RadioGroup` has no `isReadOnly` on web (it only exists on TextField and TextArea).
- **Revision:**
  - While pending, set text fields to `isReadOnly`.
  - Have the radio group ignore changes, or disable it and restore focus afterwards.
  - Mark Save as pending.
  - The synchronous ref guard stays the real protection against duplicates, because Enter in a read-only field still submits.
  - Focus targets: on a field error, the first invalid field (found by `form.elements.namedItem(name)`, since TextField has no ref). On a connection failure, focus stays put and the danger Banner, which is `role="alert"` (`Banner.tsx:23`), announces it.

**4. The structural change has no origin, and "validated" covers only fixtures.**
- The plan never says who proposes the summary card, or where DiffReview appears. A bare "proposal" card on Settings is a self-referential demo.
- **Revision:** the scripted Assistant proposes it as a request, reusing the existing request path (SPEC-GAPS G2/P9). This also tests the phone case, where the assistant is a sheet over the screen it changes.
- The summary text comes from saved settings, so the rendered node is built at runtime. Validate **that instance** with `validateScreen` before `renderSpec`, not only the JSON fixtures. Also test a deliberately invalid candidate to show the gate refuses it.
- Decide whether the diff updates if saved settings change before a decision. I'd regenerate the lines and keep the hunk ID stable: DiffReview resets its decisions only when the ID or decision changes (`DiffReview.tsx:40-45`).
- State the mapping exactly: rendered = `accepted ? candidate : baseline`, so Undo (back to pending) and Reject both show the baseline.
- Keep the form's position in the React tree stable when the summary is inserted. Uncontrolled fields that remount lose focus and cursor position even when their drafts survive.
- Record in SPEC-GAPS that building the spec from saved values is hand-wired binding (evidence for S1). Don't present it as a structural capability.

## Should-fix (cheap, affects what the evidence is worth)

- **Write the gate criteria down before testing:**
  - The stranger task script.
  - "Completed" means no help, with assists counted.
  - Record time, errors and where they hesitated.
  - Device, OS and browser for the phone check.
  - The milestone is "built, gates pending" until both gates run. Task 5 records the gates as pending, but doesn't stop the milestone being called done.
- **Demo controls versus the stranger:** an outcome picker on the page will confuse an unfamiliar person and can leak the test.
  - Make the outcomes come from the data: a short list of reserved slugs, and a connection failure on the first save of a session, switched by a clearly labelled demo setting or a hash parameter the facilitator sets.
- **Pick the state approach now:** use a small external controller read through `useSyncExternalStore`. The synchronous guard needs a value outside React's render anyway, and Task 1 currently leaves "controller or reducer" open.
- **Wiring the route** (`App.tsx:12,37,39`, `router.ts:4-15`):
  - Add `settings` to `Route`, `TITLES` and `parse`/`href`.
  - Fix the sidebar's `onNavigate` mapping, which currently sends everything except agents to releases.
  - Enable the Settings item.
  - Adding `@dna/contracts` as a dependency changes the lockfile. A workspace link should be fine under the gateway constraint, but check that `--frozen-lockfile --offline` still passes.

## Optional

- Clear (✕) on the slug field. Don't derive the slug from the name automatically, which would be scope creep.
- An "Unsaved changes" status when coming back to a page with a dirty draft.
- Ask the stranger to say what Accept would change *before* they press it. A JSON diff may be unreadable to non-developers, and that is a finding worth recording rather than designing around.

## Answers to the plan's preflight questions

- **Is the bounded summary region meaningful?** Yes, if the Assistant proposes it and the runtime instance is validated. Without that it's a staged fixture.
- **Is session-only state right?** Yes. It's honest for a disposable pilot, as long as the "reload resets" scope note stays and nothing hints at persistence.
- **Is anything becoming framework work?** Only the risk of the diff generator growing. Keep it to "context lines + stringified inserted node" with no general line diff. Everything else stays app-local.

## Disposition

All four must-fix items accepted. Controller lifetime spans routes; only application teardown cancels its generation. Retries read the current draft; discard and demo controls lock while pending. Form uses noValidate, read-only text fields and focused field errors. Assistant request path hosts the structural review; actual candidate instances are validated, form position remains stable, and reject/undo restore the empty region.

Cheap follow-ups accepted: external controller, hidden facilitator controls, deterministic reserved slugs, written human/device gate criteria, and lockfile verification. Optional clear control deferred. Unsaved status included. Milestone remains built/gates pending until actual people/device evidence exists.
