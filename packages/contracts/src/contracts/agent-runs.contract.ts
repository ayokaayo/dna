import { z } from "zod"
import { defineContract } from "../define.ts"
import { controlGhost } from "../ghost.ts"

export const AGENT_RUN_STATUSES = ["waiting", "running", "failed", "done", "stopped"] as const

export const AgentRunsContract = defineContract({
  id: "dna.agent-runs",
  name: "AgentRuns",
  layer: "organism",
  status: "experimental",
  since: "0.7.0",
  platforms: ["web", "native"],
  intent: {
    purpose:
      "The agents working in the background, as an inbox: the ones waiting on the person first, then those running, then what finished. Each says what it is doing or waiting on, and opens to its conversation.",
    useWhen: ["a person has started agents that keep running after they look away", "a home or side panel of everything that needs a decision"],
    avoidWhen: [
      { case: "the steps of one agent's task", use: "dna.plan" },
      { case: "a single request in a conversation", use: "dna.approval-request" },
    ],
  },
  props: z.object({
    title: z.string().min(1).max(40).default("Agents"),
    runs: z
      .array(
        z
          .object({
            id: z.string().min(1),
            title: z.string().min(1).max(80),
            status: z.enum(AGENT_RUN_STATUSES),
            detail: z.string().min(1).max(140).optional().describe("What it is doing or waiting on: Waiting for approval to deploy"),
            progress: z.object({ done: z.number().int().min(0), total: z.number().int().min(1) }).strict().optional(),
            updated: z.string().min(1).max(16).optional().describe("Formatted: 2m ago"),
          })
          .strict(),
      )
      .max(30),
    emptyTitle: z.string().min(1).max(60).default("No agents running"),
    reviewLabel: z.string().min(1).max(16).default("Review"),
  }),
  events: {
    open: { description: "A run's title or Review pressed", payload: "run id" },
    stop: { description: "Stop pressed on a running run", payload: "run id" },
  },
  encloses: true,
  ghost: () => ({
    kind: "column",
    gap: "md",
    children: [
      { kind: "text", style: "heading.sm", width: "short" },
      ...[0, 1, 2].map(
        () =>
          ({
            kind: "row",
            gap: "sm",
            align: "center",
            children: [
              { kind: "box", width: { icon: "sm" }, height: { icon: "sm" }, radius: "full" },
              { kind: "column", gap: "2xs", children: [{ kind: "text", style: "label.md", width: "medium" }, { kind: "text", style: "body.sm", width: "long" }] },
            ],
          }) as const,
      ),
      controlGhost("sm"),
    ],
  }),
  a11y: {
    role: "region",
    accessibleName: "required",
    notes: [
      "A region named by its title, with a list per group (Needs you, Running, Finished), each named with its count. A run's state is spoken in words before its title; its title is a button that opens it.",
    ],
  },
  examples: [
    {
      name: "Inbox",
      props: {
        runs: [
          { id: "deploy", title: "Ship the pricing page", status: "waiting", detail: "Waiting for approval to deploy to production", updated: "2m ago" },
          { id: "tests", title: "Fix the flaky checkout test", status: "running", detail: "Running the test suite", progress: { done: 3, total: 5 }, updated: "now" },
          { id: "notes", title: "Draft the release notes", status: "done", detail: "Ready to read", updated: "1h ago" },
          { id: "audit", title: "Audit colour contrast", status: "failed", detail: "Couldn't open the design file", updated: "3h ago" },
        ],
      },
    },
    { name: "Empty", props: { runs: [] } },
  ],
})
