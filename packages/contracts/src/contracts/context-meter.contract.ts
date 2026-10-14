import { z } from "zod"
import { defineContract } from "../define.ts"

/** Where a context meter turns: past `warning` it says the agent may start forgetting, past `danger` that it will. */
export const CONTEXT_LEVELS = { warning: 0.75, danger: 0.9 } as const
export type ContextLevel = "ok" | "warning" | "danger"

export function contextLevel(used: number, limit: number): ContextLevel {
  const share = used / limit
  return share >= CONTEXT_LEVELS.danger ? "danger" : share >= CONTEXT_LEVELS.warning ? "warning" : "ok"
}

/** Tokens the way people read them: 950, 8.4k, 84k, 1.2M. */
export function formatTokens(n: number): string {
  const short = (v: number, unit: string) => `${v < 10 ? Math.round(v * 10) / 10 : Math.round(v)}${unit}`
  if (n < 1000) return String(n)
  if (n < 1_000_000) return short(n / 1000, "k")
  return short(n / 1_000_000, "M")
}

export const ContextMeterContract = defineContract({
  id: "dna.context-meter",
  name: "ContextMeter",
  layer: "molecule",
  status: "experimental",
  since: "0.7.0",
  platforms: ["web", "native"],
  intent: {
    purpose:
      "How much of the model's context a conversation has used, so a person knows when the agent may start forgetting. Compact, a ring and a percentage for a composer's toolbar; in full, the count, what fills it and a way to free space.",
    useWhen: ["beside a composer, where long chats run", "a conversation's details, with what takes the space"],
    avoidWhen: [
      { case: "progress through a task", use: "dna.plan" },
      { case: "a figure on a dashboard", use: "dna.metric" },
    ],
  },
  props: z.object({
    used: z.number().int().min(0).describe("Tokens in the context now"),
    limit: z.number().int().min(1).describe("The model's context size in tokens"),
    label: z.string().min(1).max(32).default("Context"),
    variant: z.enum(["compact", "full"]).default("compact"),
    breakdown: z
      .array(z.object({ label: z.string().min(1).max(32), tokens: z.number().int().min(0) }).strict())
      .max(6)
      .optional()
      .describe("What takes the space, in full only: Instructions, Files, Conversation"),
    actionLabel: z
      .string()
      .min(1)
      .max(32)
      .optional()
      .describe("A way to free space, shown in full once the meter passes its warning level: Summarize the chat"),
  }),
  events: { action: { description: "The action pressed" } },
  ghost: (p) =>
    p.variant === "compact"
      ? { kind: "row", gap: "2xs", align: "center", children: [{ kind: "box", width: { icon: "md" }, height: { icon: "md" }, radius: "full" }, { kind: "text", style: "label.sm", width: "word" }] }
      : {
          kind: "column",
          gap: "xs",
          children: [
            { kind: "text", style: "label.md", width: "short" },
            { kind: "box", width: "fill", height: { space: "2xs" }, radius: "full" },
          ],
        },
  a11y: {
    role: "meter",
    accessibleName: "required",
    notes: [
      "A meter named by its label, its value spoken as a count and a share (84k of 200k tokens, 42%). Past the warning level the words say so too, since the colour never carries it alone.",
    ],
  },
  examples: [
    { name: "Compact", props: { used: 84000, limit: 200000 } },
    { name: "Nearly full", props: { used: 172000, limit: 200000 } },
    {
      name: "Full",
      props: {
        used: 162000,
        limit: 200000,
        variant: "full",
        breakdown: [
          { label: "Instructions", tokens: 6200 },
          { label: "Files", tokens: 98000 },
          { label: "Conversation", tokens: 57800 },
        ],
        actionLabel: "Summarize the chat",
      },
    },
  ],
})
