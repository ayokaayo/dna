import { z } from "zod"
import { defineContract } from "../define.ts"

export const ThinkingIndicatorContract = defineContract({
  id: "dna.thinking-indicator",
  name: "ThinkingIndicator",
  layer: "atom",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Shows that an agent is working before it has anything to show: DNA's mark in its loading loop, and what the agent is doing in words. An app can swap the mark (ThinkingMarkProvider).",
    useWhen: ["an agent's turn has started and no text has arrived", "a tool call or search is running inside a turn"],
    avoidWhen: [
      { case: "a request with no agent behind it", use: "dna.spinner" },
      { case: "the agent's text is already streaming", use: "dna.message with status streaming" },
    ],
  },
  props: z.object({
    label: z.string().min(1).max(60).default("Thinking").describe("What the agent is doing, in words: Thinking, Searching the web, Reading 3 files"),
  }),
  // Transient: while a screen loads, nothing is thinking yet.
  ghost: () => ({ kind: "none" }),
  a11y: {
    role: "status",
    accessibleName: "required",
    notes: ["A polite status: the label is read when it changes, the mark is drawn only. With reduced motion the mark holds still."],
  },
  examples: [
    { name: "Thinking", props: {} },
    { name: "Searching", props: { label: "Searching the web" } },
  ],
})
