# What a spec would have needed to do

Every place the pilot had to write code because a JSON screen spec (`ExampleNode`: `{ type, props, slots }`) can't say it. This list is the input for the spec runtime (route B in `prototype-readiness.md`). Component gaps the pilot hit are at the end.

Count: 16 behaviours in 5 groups, plus 8 component findings. Grouped by what the runtime would need, most common first.

## 1. State the screens share

| # | Where | What the code does | What the spec needs |
|---|---|---|---|
| 1 | `src/state.ts` (`State`), `src/store.tsx` | One store holds releases, agent runs, the conversation and where the release flow is. Every screen reads it. | A `state` block with initial values, and props that bind to it: `"rows": { "$bind": "releases" }`. |
| 2 | `src/App.tsx` (Sidebar `count`), `src/screens/Releases.tsx` (metrics) | Values worked out from state: runs waiting, the live version, "14 changes" or "0 changes". | Derived values. Either small expressions (`count(runs, status == "waiting")`) or named selectors the app registers. Expressions are the bigger design decision. |
| 3 | `Releases.tsx` (Table rows), `Assistant.tsx` (messages) | A list in state becomes rows or messages, each with a lookup (`STATUS_BADGE[status]` gives a badge's label and tone). | Repeat over an array with a template per item, plus lookup tables. |
| 4 | `Releases.tsx` (the "needs you" card, the header button), `ReleaseDetail.tsx` (notes or an empty state), `Assistant.tsx` (which request card) | Show or swap nodes by state: the card appears only while the flow waits on the person; the primary button changes label and variant by phase. | `when` on a node and a `switch` over a value. |
| 5 | `DiffReview`, `ApprovalRequest`, `PageHeader` sections | These keep their own state (decisions, the outcome, the open tab) and only report changes. The app mirrors them, so two copies can drift. | Controlled props a spec can bind both ways: `decisions`, `status`, `section`. Today a spec can set where they start, not where they are. |

## 2. Actions on events

| # | Where | What the code does | What the spec needs |
|---|---|---|---|
| 6 | `store.tsx` (`decide`, `approve`, `deny`, `run`) | An event updates state, with its payload: `decide({ hunkId, decision })`. | Named actions with payloads: `"onDecide": { "action": "decide", "with": "$event" }`. |
| 7 | `Releases.tsx` `onRowAction`, `App.tsx` Sidebar `onNavigate`, `main.tsx` toast "View" | An event moves to another screen, sometimes with a parameter from the event (the row id). | A `navigate` action with route params from the event. |
| 8 | `Releases.tsx` "Draft release" | One press does two things: open the assistant, then send it a prompt. | Action lists, run in order. |
| 9 | `Releases.tsx`, `ReleaseDetail.tsx`, `Agents.tsx` (`useAssistant`) | A button on the screen opens the assistant panel that belongs to the shell. | An `openAssistant` action (or a general "open region X") that reaches the shell from anywhere. The pilot added `useAssistant()` to `@dna/web` for this. |
| 10 | `store.tsx` (`stop`), `main.tsx` | An event shows a toast, and the toast's own action navigates. | A `toast` action whose action can itself run actions. |
| 11 | `store.tsx` (`run`, `approve`, `stop`) | Guards: Start only works while the plan is a draft; Stop is refused during a deploy with a toast saying why. | Conditions on actions, with an else branch. |
| 12 | `Agents.tsx` `onOpen` | Opening a run does different things by which run: the live one opens the assistant, a past one opens its release. | Branching on the event payload. |
| 13 | `store.tsx` (`decide`) | "Accept all" fires one `decide` per change in the same tick. Reading state from the last render saw only one decision, so the flow never moved on. That was a real bug in the pilot. | The runtime applies actions one after another against current state, not against a render snapshot. |

## 3. Screens and routes

| # | Where | What the code does | What the spec needs |
|---|---|---|---|
| 14 | `src/router.ts`, `App.tsx` | Three screens in the URL hash, one with a parameter (`#/releases/2.5.0`), a not-found screen, a top-bar title per screen, and Back that works. | A `screens` map with route patterns and params, a fallback screen, and per-screen shell values such as the TopNav title. |

## 4. The agent

| # | Where | What the code does | What the spec needs |
|---|---|---|---|
| 15 | `src/agent.ts`, `store.tsx` (`play`) | The agent is a script of timed beats: start a turn, stream words, run a tool, ask for something, wait. Stop cancels what's left. | Probably **not** the spec's job. The spec should bind a Conversation to a message stream from an agent adapter, and declare the requests an agent can make (plan, diff, approval, question) and the events that answer them. The scripted adapter here is one implementation of that. |
| 16 | `state.ts` (`flowReset`) | The request cards read one shared flow state, so drafting a second time would make the first attempt's cards show the new plan. The pilot drops the old cards. | State scoped to each request instance, so every card keeps its own answer. This matters for any agent that asks more than once. |

## 5. Things that were fine without code

The shell, sidebar, top bar, page header with sections, metrics, tables, badges, empty states, every AI component, dark mode and the phone layout (sidebar drawer, assistant sheet) all worked from props alone. Everything above is behaviour, not layout. That confirms the readiness report's bottom line.

## Component findings

1. **No Banner.** "2.5.0 needs your review" on the Releases page is a Card standing in for a page-level notice. It reads as content, not as a message. Banner is the first component to add (`Releases.tsx`).
2. **DiffReview and ApprovalRequest can't be locked.** Once the agent has moved on, Undo still works on the review card; the pilot ignores it. They need an `isLocked` prop or controlled decisions (see 5).
3. **The assistant's open state was internal to AppShell.** Added `useAssistant()` in `@dna/web` (with a test). Native will need the same before a native pilot.
4. **Toasts cover the docked assistant's composer.** The toast region sits bottom-end, over the panel. It should sit above the composer or move to the screen's side when the assistant is open.
5. **Grid reflow leaves an orphan.** Three metrics become 2 + 1 whenever the docked assistant narrows the screen below the expanded size class. The pilot uses four metrics so they make a 2 × 2. Grid could balance columns, or Metric rows could scroll.
6. **Tables don't fit phones.** The releases table clips on a 390px screen. It needs column priorities (hide "By" first) or a list layout on compact screens.
7. **Markdown headings are weak.** In the release notes, `###` headings look like body text with a large gap under them.
8. **The stylesheet has invalid CSS.** `@dna/web`'s `dist/styles.css` has Tailwind's `.container` rule with `var()` in media queries (`theme.css` maps `--breakpoint-*` to variables). Browsers drop it silently, but lightningcss, Vite's default CSS minifier, fails the build. The pilot minifies with esbuild instead (`vite.config.ts`). Fix: write literal breakpoint values in the Tailwind theme, or keep `container` from being generated.

Also: the built JavaScript is about 1.1 MB (325 KB gzipped). That's fine for a pilot, but worth checking (icons are a likely cause) before anything ships.
