import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconName } from "../tokens.ts"

export const SuggestionsContract = defineContract({
  id: "dna.suggestions",
  name: "Suggestions",
  layer: "molecule",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Prompts the person can send with one press: what to ask first, or likely next steps after an answer.",
    useWhen: ["an empty conversation, to show what the agent can do", "follow-ups under an agent's answer"],
    avoidWhen: [
      { case: "the agent needs an answer before it can go on", use: "dna.agent-question" },
      { case: "actions that are not prompts", use: "dna.button" },
    ],
  },
  props: z.object({
    label: z.string().min(1).max(40).default("Suggestions").describe("Names the group for screen readers"),
    items: z
      .array(
        z
          .object({
            id: z.string().min(1),
            label: z.string().min(1).max(80).describe("What the chip says, and what is sent unless prompt says otherwise"),
            prompt: z.string().min(1).max(2000).optional().describe("The full prompt to send, when it is longer than the label"),
            icon: IconName.optional(),
          })
          .strict(),
      )
      .min(1)
      .max(8),
    layout: z.enum(["wrap", "stack"]).default("wrap").describe("wrap: chips flow in rows. stack: one per line, full width, for longer prompts"),
  }),
  events: { select: { description: "The person picked a suggestion", payload: "{ id: string, prompt: string }" } },
  ghost: (p) => ({
    kind: p.layout === "stack" ? "column" : "row",
    gap: "xs",
    children: p.items.map(() => ({ kind: "box", width: { width: "medium", style: "label.md", pad: "sm" }, height: { control: "md" }, radius: "md" }) as const),
  }),
  a11y: {
    role: "group",
    accessibleName: "required",
    notes: ["Each suggestion is a button named by its label; pressing it sends the prompt."],
  },
  examples: [
    {
      name: "First prompts",
      props: {
        items: [
          { id: "summary", label: "Summarise this week's incidents", icon: "file" },
          { id: "plan", label: "Plan the March release", icon: "list-checks" },
          { id: "draft", label: "Draft a reply to Vinna", icon: "mail" },
        ],
      },
    },
    {
      name: "Follow-ups",
      props: {
        label: "Follow-ups",
        layout: "stack",
        items: [
          { id: "tests", label: "Add tests for the empty state" },
          { id: "native", label: "Do the same on native", prompt: "Build the same change in @dna/native and add a conformance test." },
        ],
      },
    },
  ],
})
