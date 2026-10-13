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

| Piece | Level | What it is | Phase |
|---|---|---|---|
| AiMark | atom | The mark that says "made by AI": a sparkle with an optional short label | 1 |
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
| Citation + Sources | atom + compound | Numbered marks in the text and the list of sources they point to | 2 |
| Attachment | molecule | A file in the composer or a message: name, type, size, upload progress, remove | 2 |
| AssistantPanel | organism | The always-on chat docked beside an AppShell's screen (the library-vision idea) | 3 |
| ContextMeter | molecule | How much of the model's context is used | 3 |
| DiffReview | compound | Changes the agent proposes, accepted or rejected per hunk | 3 |
| AgentRuns | organism | Background agents and what each is waiting on, an inbox of approvals | 3 |
| Markdown | atom | Rendering the agent's markdown with DNA's text styles, on both platforms | 3 |

## Open questions

- Markdown: Message text is plain paragraphs today. Rich output goes in the default slot (CodeBlock, List, Table is too high a level). A shared markdown renderer for web and native is a phase 3 piece and needs a library choice.
- Voice input is out of scope until a product needs it.

## Decisions log

(Filled as pieces land.)
