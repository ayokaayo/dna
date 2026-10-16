> **2026-10-15 update:** The original inventory below records the release-only pilot. A new settings workflow now exercises actual form submission, validation, simulated async rejection/failure/retry and a bounded structural insertion through the Assistant's DiffReview request path. See `WORKFLOW-CHECK.md`; physical-phone and unfamiliar-person gates remain pending. The historical spec-v2 suggestions below are findings, not an approved runtime roadmap.

# What a spec would have needed to do

Every place the pilot needed hand-written code because a JSON screen spec (`ExampleNode`: `{ type, props, slots }`) can't express it. The cases are sorted into the eight categories spec v2 has to cover (from "DNA as an agent-driven tool"). After them come the moments where the agent changes the screen, which is where spec patches and DiffReview matter, and then the component gaps the pilot hit.

Totals: 21 cases across 8 categories, 9 moments where the agent changes the screen, and 8 component findings. The pilot exercised forms and async states hardly at all; those categories say so instead of guessing.

## 1. State

| # | Where | What the code does | What the spec needs |
|---|---|---|---|
| S1 | `src/state.ts` (`State`), `src/store.tsx` | One store holds releases, agent runs, the conversation and the flow's phase. All three screens and the assistant read it. | A `state` block with initial values, and props that bind to it: `"rows": { "$bind": "/releases" }`. |
| S2 | `src/App.tsx` (Sidebar `count`), `src/screens/Releases.tsx` (metrics) | Values worked out from state: runs waiting on you, the live version, "14 changes" or "0 changes", the error rate before and after. | Derived values: either small expressions (`count(/runs, status == "waiting")`) or named selectors the host registers. Expressions are the larger design decision; json-render and A2UI both stop short of them. |
| S3 | `DiffReview`, `ApprovalRequest`, `PageHeader` sections | These components keep their own state (decisions, outcome, open tab) and only report changes. The app mirrors them, so the two copies can disagree. | Controlled props that a spec binds both ways (`decisions`, `status`, `section`). Today a spec can set where they start, not where they are. |
| S4 | `state.ts` (`flowReset`) | The request cards read one shared flow state. If the person drafts a second time, the first attempt's cards would show the new plan, so the pilot deletes them. | State scoped to each instance (each request card owns its answer), not just global keys. |
| S5 | `App.tsx` (theme), Sidebar `rememberAs` | Dark mode is a document attribute, and the sidebar remembers itself in the browser. | A small set of host-owned state (theme, persisted UI) the spec can read but doesn't own. |

## 2. Actions

| # | Where | What the code does | What the spec needs |
|---|---|---|---|
| A1 | `store.tsx` (`decide`, `approve`, `deny`, `run`) | An event updates state with its payload: `decide({ hunkId, decision })`. | Named actions with payloads: `"onDecide": { "action": "set", "path": "/decisions/{hunkId}", "value": "$event.decision" }`. |
| A2 | `Releases.tsx` "Draft release" | One press does two things: open the assistant, then send it a prompt. | Action lists that run in order. |
| A3 | `Releases.tsx`, `ReleaseDetail.tsx`, `Agents.tsx` (`useAssistant`) | A button on a screen opens the assistant, which belongs to the shell. | `open` and `close` actions that can reach a shell region. To make this possible, the pilot added `useAssistant()` to `@dna/web`. |
| A4 | `store.tsx` (`stop`), `main.tsx` | An event shows a toast, and the toast's own button navigates. | A `toast` action whose button runs actions in turn. |
| A5 | `store.tsx` (`run`, `approve`, `stop`) | Guards: Start only works while the plan is a draft. Stop is refused during a deploy, with a toast saying why. | Conditions on actions, with an else branch. |
| A6 | `Agents.tsx` `onOpen` | Opening a run depends on which run: the live one opens the assistant, a past one opens its release. | Branching on the event payload. |
| A7 | `store.tsx` (`decide`) | "Accept all" fires one `decide` per change in the same tick. Reading state from the last render saw only one decision, so the flow never moved on. That was a real bug, caught while testing the pilot in a browser. | The runtime applies actions one after another against current state, never against a render snapshot. |
| A8 | `Assistant.tsx` (New chat), `Message` actions | New chat clears the conversation but keeps a published release. Copy and feedback are on; retry and edit are off because nothing handles them. | A reset that clears only part of the state, and a rule that a control with no action is hidden, not left dead. |

## 3. Navigation

| # | Where | What the code does | What the spec needs |
|---|---|---|---|
| N1 | `src/router.ts`, `App.tsx` | Three screens in the URL hash, one with a parameter (`#/releases/2.5.0`), a not-found screen, Back that works and links that survive a reload. | A `screens` map with route patterns and params, plus a fallback screen. |
| N2 | `Releases.tsx` `onRowAction`, Sidebar `onNavigate`, toast "View" | Navigation started by a table row, the sidebar or a toast, with a param taken from the event. | `navigate` with params bound from `$event`. |
| N3 | `App.tsx` (`TITLES`, Sidebar `current`) | The shell changes with the screen: the top bar title and the sidebar's current item. | Values the shell takes per screen, so each screen declares its own title and nav item. |

## 4. Data and lists

| # | Where | What the code does | What the spec needs |
|---|---|---|---|
| D1 | `Releases.tsx` (Table rows), `ReleaseDetail.tsx` (changes), `Agents.tsx` (runs), `Assistant.tsx` (messages) | Arrays in state become rows, runs or messages, with a template for each. | Repeat over an array with an item template. Table and AgentRuns take arrays as props, which is easy. Messages are child nodes, which is the harder case: `{ "each": "/turns", "as": "turn", "node": { … } }`. |
| D2 | `fixtures.ts` (`STATUS_BADGE`, `KIND`) | Lookup tables map a status to a badge's label and tone. | Lookups or maps in the spec, or derived values (S2) that cover them. |
| D3 | `src/fixtures.ts` | All data is fixtures; nothing is fetched. | A `fixtures` block for prototypes now, and later a data source the host app provides. |

## 5. Conditions

| # | Where | What the code does | What the spec needs |
|---|---|---|---|
| C1 | `Releases.tsx` (the "needs you" card, the header button), `ReleaseDetail.tsx` (notes or an empty state; button label and variant) | Show, hide or swap nodes and props by state. | `when` on a node, `switch` over a value, and conditional prop values. |
| C2 | `Assistant.tsx` (`Request`) | A turn's request card depends on its kind (plan, diff, approval, suggestions). | The same `switch`, applied over a field of a list item. |

## 6. Forms and validation

The pilot had no form, so nothing was learned here. The nearest case is that the PromptInput clears itself and sends a trimmed string, which the component already handles. A second pilot flow should include a real form (settings, or "edit the plan") before spec v2's submit and validation are designed. The readiness report already lists the missing form wrapper.

## 7. Async: loading, empty, error

| # | Where | What the code does | What the spec needs |
|---|---|---|---|
| Y1 | `state.ts` (`phase`), `store.tsx` (`busy`) | Long work is modelled by hand: a phase such as `publishing`, a busy flag that turns Send into Stop, and a release whose status goes draft, then publishing, then live. | A pending state for each action, so a spec can bind `isPending` and `isStreaming` to it. |
| Y2 | `ReleaseDetail.tsx` | Notes not written yet show an EmptyState, and an unknown id shows a not-found EmptyState. | Empty and missing cases on a binding (`"empty": { … }`), not hand-written conditions. |

The pilot has no real loading or failures, because nothing is fetched. The agent's "failed" path exists only as a past run in fixtures.

## 8. Agent events

| # | Where | What the code does | What the spec needs |
|---|---|---|---|
| G1 | `src/agent.ts`, `store.tsx` (`play`) | The agent is a script of timed beats: start a turn, stream words, run a tool, ask, wait. Stop cancels what's left and steps the flow back. | Probably not the spec's job. The spec binds a Conversation to a message stream from an agent adapter; the scripted beats here are one adapter. The stream needs these events: turn started, text delta, tool started or finished, reasoning, request, turn finished, stopped. |
| G2 | `Assistant.tsx` (`Request`), `store.tsx` | The agent's requests (plan to run, changes to review, an approval, follow-ups) render as cards, and the person's answers go back to the agent as events. | Declared request types with typed answers: plan to run or edit, diff to `{ hunkId, decision }`, approval to approve or deny with remember, question to answer. These are the A2UI "agent asks, client answers" half. |
| G3 | `state.ts` (`run` upserts), `Agents.tsx` | The same agent work shows in two places at once: the conversation and the AgentRuns inbox (waiting, running, done, with progress). | The run is state the adapter updates, and both views bind to it. |

## Where the agent changes the screen

Each moment is either a **data patch** (the agent changes state and bound views update) or a **screen patch** (the agent changes the spec itself, which is where DiffReview on a spec belongs). In this pilot every change is a data patch. The script never changes a screen's structure, so screen patches still need their own test.

| # | Moment | What changes | Kind |
|---|---|---|---|
| P1 | Plan proposed (`draftRelease`) | A run appears in Agents as waiting; the Releases page gains the "ready to start" card; the sidebar count goes to 1. | Data |
| P2 | Notes written (`runPlan`) | 2.5.0 appears in Releases as Draft; its page gets notes in place of the empty state. | Data. It could naturally be a screen patch: the agent writing the notes straight into the release page, reviewed in place. |
| P3 | Changes proposed | The card becomes "needs your review"; the run says "waiting for your review of 3 changes". | Data |
| P4 | Review finished (`afterReview`) | The card becomes "waiting for approval"; the run shows progress 2 of 3. | Data |
| P5 | Version rejected | Run stopped; plan steps marked failed and skipped; the Releases button goes back to Draft release. | Data |
| P6 | Publishing (`publish`) | Release status becomes Publishing, then Live; 2.4.1 becomes Superseded; the metrics change (0 changes waiting, error rate with its change). | Data |
| P7 | Published | A toast with View; the run is done 3 of 3; the card disappears. | Data plus a toast action |
| P8 | Denied (`decline`) | Run stopped; the release stays Draft. | Data |
| P9 | Not in the pilot, but asked for constantly | "Make the error rate a chart", "add a Rolled back filter", "put the notes before the changes". | Screen patches: the agent proposes a JSON Patch to the screen spec, the person reviews it in DiffReview, and the validator checks it before it is shown. |

## What needed no code

The shell, sidebar, top bar, page header with sections, metrics, tables, badges, empty states, every AI component, dark mode and the phone layout (sidebar drawer, assistant sheet) all worked from props alone.

## Component findings

1. **No Banner.** Fixed: Banner exists on web and native, and the Releases page uses it for "2.5.0 needs your review" in place of a Card.
2. **DiffReview and ApprovalRequest can't be locked.** Fixed: DiffReview has `isLocked`, and both now follow the decisions passed in when those change.
3. **The assistant's open state was internal to AppShell.** `useAssistant()` now exists in `@dna/web`, with a test. Native needs the same.
4. **Toasts cover the docked assistant's composer.** Fixed: toasts move beside a docked assistant. The toast region sits bottom-end, on top of the panel.
5. **Grid reflow leaves an orphan.** Fixed: when a grid reflows to two columns, an odd last cell takes the whole row. Three metrics wrap to 2 + 1 whenever the docked assistant narrows the screen. The pilot uses four metrics, which makes a 2 × 2.
6. **Tables don't fit phones.** Fixed: columns marked `isSecondary` are hidden below the medium size class (web; native already lists every column). The releases table clips at 390px. It needs column priorities or a list layout on compact screens.
7. **Markdown headings are weak.** Fixed: `h5` lost its browser margins, and the smallest heading is semibold. `###` headings in the release notes look like body text with a big gap under them.
8. **Invalid CSS in the stylesheet.** Fixed: breakpoints are now written as values in the Tailwind theme. `@dna/web`'s `dist/styles.css` contains Tailwind's `.container` rule with `var()` inside media queries, because `theme.css` maps `--breakpoint-*` to CSS variables. Browsers ignore the rule, but lightningcss (Vite's default CSS minifier) fails the build. The pilot used esbuild to minify until the fix.

Also: the built JavaScript is about 1.1 MB (325 KB gzipped). That's fine for a pilot, but worth checking before export, since the icons are a likely cause.

## Workspace workflow findings (2026-10-15)

- **F1, host-owned validation:** `screens/Settings.tsx` uses a semantic `form noValidate`, field messages and focus on the first invalid field. Required/invalid React Aria fields otherwise risk native validity blocking retry. The existing field contracts need no extension for this workflow.
- **F2, uncontrolled values:** fields expose defaultValue/onChange. The host captures drafts, preserves a stable keyed form during structural insertion and remounts only the fields on explicit discard. A browser identity check proves summary insertion/undo does not remount the input. This is adequate here; it does not settle a reusable controlled-form API.
- **Y3, real async states in a simulated service:** `settings.ts` guards duplicate submissions synchronously, locks edits/discard during pending, preserves drafts after URL rejection/network failure, and retries current edits. The external controller spans routes; only full teardown invalidates pending results. No network backend is implied.
- **P10, bounded screen patch:** the scripted Assistant proposes inserting a summary Card into an empty Stack region above the form. The actual runtime spec is validated before render, with a negative test for invalid candidates. Accept selects that candidate; Reject/Undo select the validated baseline. Diff lines come from the inserted node. This is a genuine structural change in one region; the live form remains JSX.
- **S6, explicit saved-value binding:** host code builds the summary from saved settings and regenerates the displayed diff when they change. That is hand-wired data binding, not a new capability in the JSON schema. The stable hunk ID carries the structural decision while its data updates.
- **Evidence boundary:** automated Chromium checks cover desktop/phone-sized viewports in light/dark. They cannot establish physical-device keyboard behavior, screen-reader usability or whether an unfamiliar person understands the diff.
