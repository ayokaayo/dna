# AI-native components

Started 2026-10-13. DNA is the Design-Native Agent design system, so the components an agent and a person use together are first-class parts of the catalog, held to the same rules as everything else: one contract, web and native renderers, examples rendered and axe-checked on both, a loading ghost, and screen specs an agent can write and `dna validate` can check.

This doc is the plan and the record for that set. `handoff.md` stays the general handoff; this one covers only the AI-native pieces.

## Principles

1. **The agent is a participant, not a feature.** Its output, its work in progress and its requests to the person each have a component, so a product never improvises them.
2. **Say what is AI.** Anything an agent wrote or did carries a mark (AiMark), and anything it is still doing says so in words, not only by motion.
3. **The person stays in control.** Any action with side effects can be put to the person first (ApprovalRequest), any plan can be read and edited before it runs (Plan), and an agent that lacks something asks (AgentQuestion) instead of guessing. Stop is always one press away while it streams.
4. **Show the work, folded.** Reasoning, tool calls and sources are there to inspect, closed by default, so the answer leads.
5. **Specs, not JSX.** Every piece is serializable, so an agent can describe a whole conversation, including its approvals, as a screen spec.
6. **Accessible while it streams.** The transcript is a log that announces finished messages, not every token; status changes are spoken in words.

## Catalog and levels

Levels follow `LAYER_RANK`: a slot only takes its own level or below, so the chat pieces are compounds and the transcript that holds them is an organism.

Status: phases 1 and 2 are built on web and native (branch `claude/ai-native-components-ae7s7a`; phase 1 merged in PR #7, phase 2 and the polish pass in PR #8). Phase 3 is planned.

| Piece | Level | What it is | Phase |
|---|---|---|---|
| AiMark | atom | The mark that says "made by AI": the DNA mark with an optional short label | 1 |
| ThinkingIndicator | atom | Three pulsing dots and a label ("Thinking", "Searching the web") while the agent works before it has words | 1 |
| CodeBlock | molecule | Code with its language and a copy button, wrapping or scrolling | 1 |
| Suggestions | molecule | Prompts the person can send with one press, as a row of chips | 1 |
| Message | compound | One turn: who said it, the text, its state (streaming, stopped, error), its actions (copy, retry, feedback, edit) and anything below it in its slot | 1 |
| PromptInput | compound | The composer: a growing field, attachments, a tools slot, send and stop; Enter sends, Shift+Enter breaks the line | 1 |
| Conversation | organism | The transcript as a log, an empty state with suggestions, and the composer pinned to the bottom | 1 |
| Reasoning | compound | The agent's thinking, folded under "Thought for 12s" | 2 |
| ToolCall | compound | One tool the agent used: its name, state, input and output, folded | 2 |
| ApprovalRequest | compound | Human in the loop: the agent asks before an action, with what it will do, the risk, and Approve / Deny (optionally "always allow") | 2 |
| AgentQuestion | compound | Human in the loop: the agent asks the person to choose or type something before it goes on | 2 |
| Plan | compound | The steps the agent will take or is taking, each with its state; can be approved or edited before it runs | 2 |
| Sources | compound | The numbered list of what an answer drew on | 2 |
| Citation | atom | A numbered mark inside the text pointing at a source; written [1] in an answer's Markdown | 3 (built) |
| Attachment | molecule | A file in the composer or a message: name, type, size, upload progress, remove | 2 |
| AssistantPanel | organism | The always-on chat docked beside an AppShell's screen (the library-vision idea) | 3 (built) |
| ContextMeter | molecule | How much of the model's context is used | 3 (built) |
| DiffReview | compound | Changes the agent proposes, accepted or rejected per hunk | 3 (built) |
| AgentRuns | organism | Background agents and what each is waiting on, an inbox of approvals | 3 (built) |
| Markdown | molecule | The agent's Markdown drawn with DNA's text styles, on both platforms (a molecule, since code becomes a CodeBlock) | 3 (built) |

## How they fit together

- **Message** has two slots. `work` sits above the text and holds what the agent did: ThinkingIndicator, Reasoning, ToolCall, Plan. The default slot sits under the text and holds what it produced or needs: CodeBlock, List, Table, Sources, Attachment, Suggestions, and the requests ApprovalRequest, AgentQuestion and Plan.
- **Conversation** takes Messages, one Suggestions for its empty state, and one PromptInput as its composer. **PromptInput** takes Attachments above the field and up to three tools (Select, Menu, Button, Switch) in its toolbar.
- Screens: `examples/screens/assistant.json` (a chat inside the app shell) and `examples/screens/agent-run.json` (a plan, tool calls, a high-risk approval, a question and sources in one run).

## Decisions log

- 2026-10-13 Messages use the "quiet split" (Miguel, decision card). The person's turn sits in a grey box at the end of the row, at most 85% wide. The agent's turn is flush and full width, with an AiMark and its name. Avatars are left out.
- The transcript is a polite `log`. A streaming message is `aria-busy`, so it is read once when it finishes, not word by word. ThinkingIndicator is a polite status.
- A message's actions are boxless icon buttons in a toolbar. They are allowed without a box because Message gives them the enclosed context, the way Card does. They hide while streaming. A failed answer shows its own Retry and has no rating.
- Copy: the web writes the clipboard itself. Native has no clipboard of its own, so it calls `onCopy` and the app writes it (for example with expo-clipboard). Both say Copied for 2s.
- PromptInput: Enter sends and Shift+Enter breaks the line by default. `submitOn: "mod-enter"` is for long prompts. ⌘/Ctrl+Enter always sends. Escape stops while streaming. On a phone the return key breaks the line, so only Send sends.
- Conversation keeps to the newest message while the person is within 48px of the bottom. Scrolled up, it stays put and shows Jump to latest. Transcript and composer share `size.content.md` (48 body ems, 672px in theme zero).
- ApprovalRequest: risk is said in words (a Badge) and in colour (the icon). High risk makes Approve a danger button; the box itself stays light (see the polish pass). After a press it shows the outcome straight away, before the app updates `status`.
- AgentQuestion: a single choice answers on one press, so each option is a button. With `multiple`, the options are toggles and Send sends them. "Something else" takes free text. At most one option is marked Recommended.
- Plan and ToolCall say each step's state in words (Done, Running, Failed, Skipped, To do). The marks are a ring, a spinner, a check, a cross or a dash, and are drawn only.
- Motion: `motion-thinking` (the dots brighten in turn, opacity only) and `motion-caret` (blinks, and stays lit under reduced motion), both timed by the spin period. Native uses `useThinkingDots` and `useBlink`.
- Agent icons added: send, stop, paperclip, mic, thumbs-up, thumbs-down, bot, brain, wrench, terminal, code, play, pause, quote, book, list-checks, hand, shield, lightbulb, chat.

- 2026-10-13 Polish pass, after Miguel's review ("surfaces don't all need fills and strong strokes, icons look weird, icon and text misaligned, spacing rough"):
  - Agent chrome draws icons in line form (Miguel, decision card) (`LineIcons`: fill and duotone become regular, other weights stay). This covers message toolbars, code copy, work lines, state marks and request heads. Under fill, a row of copy, retry and thumbs mixed solid shapes with strokes. AiMark keeps the theme's weight. A rating that is on turns to fill.
  - Toolbar icons (`IconActions`) are 14px, muted until hovered, and pulled back by half a small button's padding so the first glyph lines up with the text edge (the end edge for the person's turn).
  - Requests (Plan, ApprovalRequest, AgentQuestion) share one box: a light stroke, no fill, and nothing inside boxed again. A head (`RequestHead`) centres its icon and end piece on the title's first line. Question options are hairline rows running to the box's edges, not outlined boxes. The answer field and Send share a row. Actions are small buttons.
  - CodeBlock sits on the sunken fill with no stroke, so it nests in an approval or tool call without double lines.
  - Sources: plain subtle numbers in a fixed column, no chips. The site is in the subtle colour.
  - Rhythm: a message's parts are 12px apart (sm), its work lines 4px (2xs), a request's parts 16px (md). A fold's rule runs down the middle of its line's mark, and its content starts where the line's words start.

- 2026-10-14 Halo (Miguel): the style after Cloudflare's big search box, kept for the few objects that matter most on a screen. The object keeps its own light stroke and a small lift (`shadow.halo`). Around it is a gap on the canvas colour (`size.halo.gap`, 6px) and a second, outer stroke. On the web it is the `halo` utility, drawn with box-shadow so it takes no layout space (leave the gap plus a stroke around it). On native it is a wrapping view. The chat composer (PromptInput) is the first to wear it. Focus inside darkens the inner stroke.

- 2026-10-14 Markdown and citations (Miguel picked them next):
  - One parser for both platforms, in `@dna/contracts` (`parseMarkdown`). It has no dependency and no HTML, and it never throws. It parses half-written text, so it runs on every streamed token: an open code fence is code so far, and an unclosed `**` is two asterisks. It covers paragraphs, three heading levels, nested lists, fenced code, quotes, rules and pipe tables. Inline, it covers bold, italic, code, links, bare URLs and citations `[1]` or `[1, 3]`. A single line break stays a break, as chat expects.
  - Only web, mail, phone, relative and #anchor links survive; any other scheme (javascript:, data:) is kept as text.
  - Message reads an agent's turn as Markdown and a person's as plain text; `format` overrides. `sources` lists them under the text (as Sources) and links the citations to them, so one prop does both. A citation without a source is drawn but is not a link.
  - Headings inside a turn are h3 to h5, so they sit under the page's own. Code becomes a CodeBlock and a table becomes a real table that scrolls sideways. A citation is a small number on the neutral fill, named by its source's title.

- 2026-10-14 Edge-to-edge screens: AppShell's `inset` is `padded` by default (space.lg around the screen) or `none`, for a screen that scrolls and pads itself. A Conversation inside a shell takes `none`, so its own md side padding is the only margin and a phone keeps 48px more width for the transcript. Conversation keeps its padding because it is also used outside a shell. The assistant screen spec uses it.

- 2026-10-14 AssistantPanel (recommended on the card; Miguel can still redirect):
  - A bar as tall as the top bar (the DNA mark, the title, up to two actions, Close) over a Conversation. It is a complementary landmark named by its title.
  - AppShell takes it in an `assistant` slot. It docks at the end of the screen, under the top bar, at `size.panel.md` (400px, a new token) with a start rule. Below the expanded size class it opens over the screen as a sheet from the end edge (a modal dialog named by the panel's title; Escape returns focus to the toggle).
  - The top bar shows an Assistant toggle button when the shell has an assistant, so no screen wires its own; below the medium size class it keeps only its mark. This replaces an "Ask AI" button in the workspace screen.
  - `assistantOpen` starts it open only where it docks. A phone starts it closed, since a sheet that opens itself would cover the screen.
  - The bar's icons are line weight (agent chrome); the DNA mark stays as in AiMark.

- 2026-10-14 The AI mark is DNA's own logo (Miguel's artwork: one cell dividing in two, and since the newer pack a third lobe above), not a sparkle. Its path lives once in `@dna/contracts` (`DNA_MARK`) and draws as the icon `dna` on both platforms, solid in every weight and in the current text colour. AiMark, the assistant bar, the Assistant toggle and Ask AI entries use it, and so do the library's header and favicon. `sparkle` stays in the kit for non-AI uses. (It was Phosphor's helix for a few minutes before the logo arrived.)

- 2026-10-14 DiffReview (Miguel's pick on the card):
  - A request box (like ApprovalRequest) headed by the title and a +n −m count, then each file's path and its changes. A change is a sunken block: a bar with its header and two quiet icon actions (reject, accept), over the lines in code type that scroll sideways.
  - Added and removed lines carry a sign and a success or danger tint, and say "Added:" or "Removed:" to a screen reader, so colour is never the only cue.
  - A decided change shows its status word and Undo in place of the actions. A rejected change drops its tints and goes subtle, so what stays reads first.
  - Accept all and Reject all show only while more than one change is open. Once none are, the footer reads the outcome ("2 accepted, 1 rejected").
  - Each decision fires `decide` with the change id. A Message can carry it; the agent-run screen shows one.
  - Per-change button rows were tried first and read as noise, so the actions moved into each change's bar.

- 2026-10-14 DNA's mark moves (Miguel's approved loops, from the logo pack; sources in `docs/brand/dna-*-animated.svg`):
  - The loading loop (2.4s) is ThinkingIndicator's default mark, in place of the three dots, at icon.lg in the default text colour. `ThinkingMarkProvider` swaps it for any app (`ThinkingDots` stays exported).
  - The signature loop (11s) is for a large brand moment: it heads Conversation's empty state, at space.3xl. The library header keeps the still logo, since an 11s loop beside navigation would distract.
  - Updated the same day to Miguel's newer pack ("Branch Open", liquid): the logo gained a third lobe set apart above, and each loop now moves three blobs (translate, rotate and scale keyframes) under a liquid filter, a blur cut at a threshold so the blobs merge like drops. The keyframes live once in `@dna/contracts` (`DNA_*_MOTION`, generated by `scripts/brand-motion.ts`, exact to the source; about 30KB for both, so no more on-demand loading). Web plays them as SMIL inside an inline SVG, so the browser animates with no script; native steps the same keyframes from JS at about 30fps and applies the same filter through react-native-svg's FeGaussianBlur and FeColorMatrix.
  - Reduced motion draws the still logo, as the source files do.
  - The still logo (`DNA_MARK`, now two shapes) drops the source's light blur-and-threshold filter: it gives the same shape, but at icon sizes it only adds jagged edges.

- 2026-10-14 ContextMeter and AgentRuns (recommended on the card; Miguel can still redirect):
  - ContextMeter is a meter of tokens used. Compact (a ring and a percentage) sits in a PromptInput's tools slot; full shows the count over a bar, what takes the space, and past 75% a sentence and an optional action (such as Summarize the chat). It turns warning at 75% and danger at 90% (`CONTEXT_LEVELS`), and says so in words as well as colour. Tokens read as 950, 6.2k, 84k, 1.3M (`formatTokens`).
  - React Aria's Meter was dropped for a plain role="meter": it adds progressbar as a fallback role, and axe then rejects the value attributes.
  - AgentRuns is an inbox of background agents grouped as Needs you (a raised hand in the warning colour, with Review), Running (with Stop, in words, since a stop glyph alone read as a checkbox) and Finished. A run's title opens it. Below the medium size class (and always on native) the time and action drop under the run.
  - The agent-run screen's composer shows a ContextMeter; the workspace dashboard shows an Agents inbox.

- 2026-10-14 Native preview (Miguel, decision card): `pnpm --filter @dna/native preview` builds `packages/native/preview/dist/index.html`, every contract example drawn by the native components through react-native-web, light and dark side by side on a 390px screen (`#c-Name` shows one). It is a look, not a device test: browser text layout differs slightly from Yoga, expo-blur is a CSS blur, and haptics and the keyboard are absent. First pass found and fixed:
  - Button pinned itself with `alignSelf: flex-start`, so in a centred row (AssistantPanel's header) it rode to the top, and in a bottom-aligned row (AgentQuestion's Send) it ignored the row. It now hugs its label through a row wrapper and follows the parent's alignment. Compact ContextMeter does the same, for the composer's tool row. Other hugging pieces got the same fix in the alignment sweep below.
  - DiffReview's add and remove tints stopped at the end of short lines: a percentage min-width resolves to nothing inside a horizontal ScrollView. The content now grows to the full width.
  - A Citation standing alone stretched to its column's width.
  - Left for the dark mode sweep: dark `bg.sunken` equals `bg.canvas`, so a CodeBlock or diff hunk directly on the canvas loses its fill, and the disabled primary Button's label is faint.

- 2026-10-14 Dark mode sweep (recommended on the card; Miguel can still redirect):
  - Code containers (CodeBlock, DiffReview hunks, and so ToolCall's input and output) now carry a light stroke as well as the sunken fill. In dark, `bg.sunken` equals `bg.canvas`, and in light it is barely darker (about 1.06:1), so on the canvas (a chat in the main column) the fill alone vanished. A stroke reads in both modes and on any background; a darker dark step would only reach about 1.08:1.
  - Inline code in Markdown uses the neutral fill (like Citation and Kbd) instead of sunken, for the same reason.
  - Dark `fg.disabled` moves from neutral 600 to 500. On a disabled button's neutral fill it was 1.4:1; it is now about 2:1, as in light mode. Disabled text stays exempt from the text minimum and still reads dimmer than `fg.subtle`.
  - Only theme zero exists, so the "second theme" check waits for one.

- 2026-10-14 Native keyboard (Miguel, decision card): native Conversation keeps its composer above the on-screen keyboard by itself (`lib/keyboard.ts`, `useKeyboardInset`). It measures the conversation in window coordinates and pads its bottom by whatever the keyboard covers, so it works under a header, a tab bar or in AssistantPanel's sheet without an offset to tune, and drops to 0 when the platform already resized the window (Android's adjustResize). On iOS it follows the keyboard's own duration and curve. The log stays on the latest message as it shortens, taps on the transcript don't dismiss the keyboard first, and dragging the transcript down dismisses it on iOS. Apps should drop their own KeyboardAvoidingView around a Conversation; if one stays, the next layout measures no overlap and the padding falls back to 0.

- 2026-10-14 Alignment sweep (Miguel, decision card): native pieces that hug their content (Badge, Counter, Kbd, AiMark, Checkbox, Switch, radios, Spinner, ThinkingIndicator, ToolCall, Attachment, Link, Menu, Tooltip and Popover triggers) no longer pin `alignSelf: flex-start`. They sit in `Hug` (`lib/hug.tsx`), a row wrapper, as Button and ContextMeter already did, so a centred bar centres them and a column still keeps them at the start. Measured in the native preview (`#rows`, a 56pt centred bar): Badge, Counter, Kbd and AiMark sat 17 to 18pt above the midline; all now sit on it. ToolCall and Attachment shrink with `flexShrink` inside the wrapper instead of `maxWidth: 100%`. Tabs keeps its pin: it is a horizontal scroller, not a hugging piece.

## Open list

1. ~~Markdown in Message text, then Citation marks inline.~~ Built 2026-10-14 (see the decisions log).
2. ~~AppShell pads its screen (p-lg) and Conversation pads its transcript too, which is tight on phones.~~ Fixed 2026-10-14 with AppShell `inset` (see the decisions log).
3. Phase 3: ~~AssistantPanel~~, ~~DiffReview~~, ~~ContextMeter~~, ~~AgentRuns inbox~~ (all built 2026-10-14). Phase 3 is done.
4. ~~Native Conversation leaves keyboard avoidance to the app.~~ Built 2026-10-14 (see the decisions log).
5. Voice input is out of scope until a product needs it.
6. ~~Dark mode: `bg.sunken` matches `bg.canvas` in dark, and disabled primary labels are faint.~~ Fixed 2026-10-14 (see the decisions log).
