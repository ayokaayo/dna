import { z } from "zod"
import { defineContract, type ContractId } from "../define.ts"
import { CITED_SOURCE } from "./citation.contract.ts"

/** What a message can hold below its text: rich output an agent produces. */
export const MESSAGE_CONTENT: ContractId[] = [
  "dna.code-block", "dna.suggestions", "dna.text", "dna.stack", "dna.list", "dna.table", "dna.badge", "dna.link", "dna.divider",
  "dna.sources", "dna.attachment", "dna.approval-request", "dna.diff-review", "dna.agent-question", "dna.plan",
]

/** What an agent did before it answered, shown above its text. */
export const MESSAGE_WORK: ContractId[] = ["dna.thinking-indicator", "dna.reasoning", "dna.tool-call", "dna.plan"]

export const MESSAGE_ACTIONS = ["copy", "retry", "edit", "feedback"] as const

export const MessageContract = defineContract({
  id: "dna.message",
  name: "Message",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "One turn in a conversation: who said it, the text, its state while an agent writes it, and the actions on it.",
    useWhen: ["each turn of a chat with an agent", "a person's message in a thread an agent takes part in"],
    avoidWhen: [
      { case: "a notice about the conversation itself, such as a model change", use: "dna.message with role system" },
      { case: "a comment on an object, outside a conversation", use: "dna.list-item" },
    ],
  },
  props: z
    .object({
      role: z.enum(["user", "assistant", "system"]).describe("user: the person, in a quiet box at the end of the row. assistant: the agent, flush and full width. system: a centred note"),
      author: z.string().min(1).max(60).optional().describe("Who wrote it. Defaults to You for user and Assistant for assistant"),
      text: z.string().max(20000).default("").describe("What was said. An agent's turn is read as Markdown (headings, lists, code, tables, links, citations like [1]); a person's as plain text"),
      format: z.enum(["markdown", "plain"]).optional().describe("How the text is read. Defaults to markdown for assistant and plain for user and system"),
      sources: z.array(CITED_SOURCE).max(20).optional().describe("What the answer drew on, listed under the text; citations like [1] in the text link to them"),
      sourcesLabel: z.string().min(1).max(40).optional().describe("The label over the sources. Defaults to Sources"),
      status: z
        .enum(["complete", "streaming", "stopped", "error"])
        .default("complete")
        .describe("streaming: still being written, with a caret and no actions. stopped: the person stopped it. error: it failed, with a Retry"),
      activity: z.string().min(1).max(60).optional().describe("While streaming with no text yet: what the agent is doing, such as Searching the web"),
      error: z.string().min(1).max(200).optional().describe("Why it failed, shown when status is error"),
      time: z.string().min(1).max(24).optional().describe("Formatted by the app: 10:42, Yesterday"),
      actions: z
        .array(z.enum(MESSAGE_ACTIONS))
        .max(4)
        .optional()
        .describe("Actions under the message. Defaults: assistant copy, retry and feedback; user edit and copy; system none"),
      feedback: z.enum(["up", "down"]).optional().describe("The rating already given, when the app remembers it"),
    })
    .refine((p) => p.role === "assistant" || p.status === "complete", { message: "Only assistant messages stream, stop or fail", path: ["status"] }),
  events: {
    copy: { description: "Copy pressed; the web copies the text itself", payload: "string" },
    retry: { description: "Retry pressed: write this answer again" },
    edit: { description: "Edit pressed on a person's message" },
    feedback: { description: "A rating was given or taken back", payload: '"up" | "down" | null' },
  },
  slots: {
    work: { description: "What the agent did before answering, above the text: thinking, tool calls, a plan", accepts: MESSAGE_WORK },
    default: { description: "Under the text: code, lists, tables, sources, files, follow-up suggestions, and the agent's requests (an approval, a question, a plan to run)", accepts: MESSAGE_CONTENT },
  },
  // A name bar, two lines of text, then the content's ghosts.
  ghost: (p) => ({
    kind: "column",
    gap: "xs",
    children: [
      ...(p.role === "system" ? [] : [{ kind: "text", style: "label.md", width: "short" } as const]),
      { kind: "text", style: "body.md", width: "medium", lines: p.role === "assistant" ? 3 : 1 },
      { kind: "slot", take: 20 },
    ],
  }),
  a11y: {
    role: "article",
    accessibleName: "none",
    notes: [
      "Each message is an article named by its author line, so screen reader users can move from turn to turn.",
      "While streaming the message is marked busy, so a conversation log announces it once, when it is finished, not word by word.",
      "Feedback buttons are toggles (pressed or not); the copy button says Copied for a moment after.",
    ],
  },
  examples: [
    { name: "Person", props: { role: "user", author: "Miguel Ferreira", text: "Can you summarise what changed in the navigation this week?", time: "10:42" } },
    {
      name: "Answer",
      props: {
        role: "assistant",
        author: "DNA",
        time: "10:42",
        text: "Three things changed in the navigation this week:\n\n- The sidebar **remembers** whether it was collapsed [1].\n- The command palette opens with `⌘K` from anywhere [2].\n- Popovers gained one level of submenus.",
        feedback: "up",
        sources: [
          { id: "1", title: "Sidebar", href: "https://example.com/kumo/sidebar", site: "kumo-ui.com" },
          { id: "2", title: "Command palette", href: "https://example.com/kumo/command-palette", site: "kumo-ui.com" },
        ],
      },
    },
    {
      name: "With code",
      props: { role: "assistant", text: "Install the web package and its tokens:" },
      slots: { default: [{ type: "CodeBlock", props: { language: "bash", code: "pnpm add @dna/web @dna/tokens" } }] },
    },
    {
      name: "Working",
      description: "What the agent did above its text; what it needs from the person under it.",
      props: { role: "assistant", author: "DNA", text: "The staging database is out of date with main. I can drop it and rebuild it from the seed." },
      slots: {
        work: [
          { type: "Reasoning", props: { duration: "6s", text: "Staging is three migrations behind main; rebuilding is faster than migrating." } },
          { type: "ToolCall", props: { name: "query_db", title: "Checked the staging schema version", duration: "0.4s" } },
        ],
        default: [{ type: "ApprovalRequest", props: { title: "Drop and rebuild northwind-staging", risk: "high", approveLabel: "Rebuild" } }],
      },
    },
    { name: "Thinking", description: "Streaming, before any text arrives.", props: { role: "assistant", status: "streaming", activity: "Reading 3 files" } },
    { name: "Streaming", props: { role: "assistant", status: "streaming", text: "The sidebar now remembers whether it was" } },
    { name: "Stopped", props: { role: "assistant", status: "stopped", text: "The sidebar now remembers" } },
    { name: "Failed", props: { role: "assistant", status: "error", error: "The connection dropped before the answer finished." } },
    { name: "System", props: { role: "system", text: "Vinna Garciano joined the conversation" } },
  ],
})
