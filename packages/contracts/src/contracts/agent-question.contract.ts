import { z } from "zod"
import { defineContract } from "../define.ts"
import { controlGhost } from "../ghost.ts"

export const AgentQuestionContract = defineContract({
  id: "dna.agent-question",
  name: "AgentQuestion",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Human in the loop: an agent needs a choice or a fact before it goes on. Its options answer with one press, several can be picked when it allows, and Other takes free text.",
    useWhen: ["a request has more than one reasonable reading", "the agent lacks a value only the person has: a name, a date, a preference"],
    avoidWhen: [
      { case: "permission for an action", use: "dna.approval-request" },
      { case: "prompts the person may or may not send", use: "dna.suggestions" },
      { case: "a form that is part of the product", use: "dna.radio-group" },
    ],
  },
  props: z
    .object({
      title: z.string().min(1).max(200).describe("The question, in a sentence"),
      description: z.string().min(1).max(240).optional(),
      options: z
        .array(
          z
            .object({
              id: z.string().min(1),
              label: z.string().min(1).max(80),
              description: z.string().min(1).max(160).optional().describe("What picking it means"),
              recommended: z.boolean().default(false).describe("Marks the agent's own recommendation"),
            })
            .strict(),
        )
        .max(6)
        .default([]),
      multiple: z.boolean().default(false).describe("Several options can be picked, then sent together"),
      allowOther: z.boolean().default(true).describe("Adds a field for an answer that is not among the options"),
      allowSkip: z.boolean().default(false).describe("Adds Skip: the agent goes on with its own default"),
      status: z.enum(["pending", "answered", "skipped"]).default("pending"),
      answer: z.string().min(1).max(400).optional().describe("The answer given, shown once answered"),
    })
    .refine((p) => p.options.length > 0 || p.allowOther, { message: "A question needs options, a free-text answer, or both", path: ["options"] })
    .refine((p) => p.options.filter((o) => o.recommended).length <= 1, { message: "Recommend one option at most", path: ["options"] }),
  events: {
    answer: { description: "Answered", payload: "{ ids: string[], text?: string }" },
    skip: { description: "Skipped" },
  },
  encloses: true,
  ghost: (p) => ({
    kind: "column",
    gap: "sm",
    panel: true,
    children: [
      { kind: "text", style: "heading.sm", width: "long" },
      ...(p.status === "pending" ? p.options.map(() => ({ kind: "box", width: "fill", height: { control: "lg" }, radius: "md" }) as const) : []),
      ...(p.status === "pending" && p.allowOther ? [{ kind: "box", width: "fill", height: { control: "md" }, radius: "md" } as const, controlGhost("md")] : []),
    ],
  }),
  a11y: {
    role: "group",
    accessibleName: "required",
    notes: [
      "Named by the question. A single choice sends at once, so each option is a button; with multiple they are toggles (pressed or not) and Send sends them.",
      "The recommended option says so in words.",
    ],
  },
  examples: [
    {
      name: "One choice",
      props: {
        title: "Which environment should I deploy to?",
        options: [
          { id: "staging", label: "Staging", description: "Safe to break; Vinna's team tests there first.", recommended: true },
          { id: "production", label: "Production", description: "Live for every customer." },
        ],
      },
    },
    {
      name: "Several",
      props: {
        title: "Which screens should the audit cover?",
        multiple: true,
        allowOther: false,
        allowSkip: true,
        options: [
          { id: "dashboard", label: "Dashboard" },
          { id: "settings", label: "Account settings" },
          { id: "project", label: "Project detail" },
        ],
      },
    },
    { name: "Free text", props: { title: "What should the release be called?", description: "I'll use it in the changelog and the tag." } },
    { name: "Answered", props: { title: "Which environment should I deploy to?", status: "answered", answer: "Staging" } },
  ],
})
