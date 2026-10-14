import { z } from "zod"
import { defineContract } from "../define.ts"

export const ConversationContract = defineContract({
  id: "dna.conversation",
  name: "Conversation",
  layer: "organism",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A whole chat with an agent: the transcript, which keeps to the newest message as it grows, an empty state (DNA's signature mark, a title and suggestions), and the composer pinned to the bottom.",
    useWhen: ["a page or panel whose job is talking to an agent", "an assistant docked beside a screen"],
    avoidWhen: [
      { case: "a single answer in an ordinary screen", use: "dna.message" },
      { case: "comments on an object", use: "dna.list" },
    ],
  },
  props: z.object({
    label: z.string().min(1).max(60).default("Conversation").describe("Names the transcript for screen readers"),
    emptyTitle: z.string().min(1).max(80).default("How can I help?").describe("Shown while there are no messages"),
    emptyDescription: z.string().min(1).max(200).optional(),
  }),
  events: {},
  slots: {
    default: { description: "The messages, oldest first", accepts: ["dna.message"] },
    suggestions: { description: "Shown under the empty title while there are no messages", accepts: ["dna.suggestions"], max: 1 },
    composer: { description: "Pinned under the transcript", accepts: ["dna.prompt-input"], max: 1 },
  },
  // Layout: the transcript and composer draw for real, their messages as ghosts.
  ghost: () => ({ kind: "frame" }),
  a11y: {
    role: "log",
    accessibleName: "required",
    notes: [
      "The transcript is a polite log: a finished message is read once when it arrives; a streaming one waits until it is done.",
      "Scrolled up, a Jump to latest button appears and new messages no longer pull the view down.",
    ],
  },
  examples: [
    {
      name: "Chat",
      props: { label: "Chat with DNA" },
      slots: {
        default: [
          { type: "Message", props: { role: "user", text: "What does the dashboard screen use?" } },
          { type: "Message", props: { role: "assistant", author: "DNA", text: "A page header, a row of four metrics in a two-column grid on phones, and a section with the activity list." } },
        ],
        composer: [{ type: "PromptInput", props: {} }],
      },
    },
    {
      name: "Empty",
      props: { emptyDescription: "Ask about components, tokens or screens." },
      slots: {
        suggestions: [{ type: "Suggestions", props: { items: [{ id: "a", label: "Which button for a destructive action?" }, { id: "b", label: "Build a settings screen" }] } }],
        composer: [{ type: "PromptInput", props: {} }],
      },
    },
  ],
})
