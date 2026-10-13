import { z } from "zod"
import { defineContract } from "../define.ts"

export const AiMarkContract = defineContract({
  id: "dna.ai-mark",
  name: "AiMark",
  layer: "atom",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Says that something was made or done by AI: a sparkle, with a short label unless the context already says it.",
    useWhen: [
      "beside an agent's name in a conversation",
      "on a summary, draft or value an agent wrote into an ordinary screen",
      "on a button or field that an agent fills in",
    ],
    avoidWhen: [
      { case: "a status or category that is not about AI", use: "dna.badge" },
      { case: "the agent is still working", use: "dna.thinking-indicator" },
    ],
  },
  props: z.object({
    label: z.string().min(1).max(24).default("AI").describe("What it says: AI, AI generated, Drafted by AI. It is the accessible name"),
    hideLabel: z.boolean().default(false).describe("Shows only the sparkle; the label stays as its accessible name"),
    size: z.enum(["sm", "md"]).default("sm").describe("sm sits in a label line; md sits beside a heading"),
  }),
  // Known before any data arrives, so it draws for real.
  ghost: () => ({ kind: "frame" }),
  a11y: {
    role: "img",
    accessibleName: "required",
    notes: ["Read as its label, once. The sparkle is drawn, never read."],
  },
  examples: [
    { name: "Label", props: {} },
    { name: "Sparkle only", description: "Beside an agent's name, where the name already says who.", props: { label: "AI generated", hideLabel: true } },
    { name: "Drafted", props: { label: "Drafted by AI", size: "md" } },
  ],
})
