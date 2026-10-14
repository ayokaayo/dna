import { z } from "zod"
import { defineContract } from "../define.ts"
import { controlGhost } from "../ghost.ts"

export const PLAN_STEP_STATUSES = ["pending", "running", "done", "failed", "skipped"] as const

export const PlanContract = defineContract({
  id: "dna.plan",
  name: "Plan",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "The steps an agent will take or is taking, each with its state and how far it has got. As a draft, the person approves or edits it before anything runs.",
    useWhen: ["a task of several steps, shown before it starts", "progress through a long-running task"],
    avoidWhen: [
      { case: "a single action that needs permission", use: "dna.approval-request" },
      { case: "steps of a form the person fills in", use: "dna.tabs with variant progress" },
    ],
  },
  props: z.object({
    title: z.string().min(1).max(80).default("Plan"),
    steps: z
      .array(
        z
          .object({
            id: z.string().min(1),
            label: z.string().min(1).max(120),
            description: z.string().min(1).max(240).optional(),
            status: z.enum(PLAN_STEP_STATUSES).default("pending"),
          })
          .strict(),
      )
      .min(1)
      .max(20),
    isDraft: z.boolean().default(false).describe("Not started: shows Run and Edit, so the person approves the plan first"),
    runLabel: z.string().min(1).max(24).default("Run plan"),
  }),
  events: {
    run: { description: "Run pressed on a draft" },
    edit: { description: "Edit pressed on a draft" },
  },
  encloses: true,
  ghost: (p) => ({
    kind: "column",
    gap: "sm",
    panel: true,
    children: [
      { kind: "text", style: "heading.sm", width: "short" },
      ...p.steps.map(() => ({ kind: "row", gap: "xs", align: "center", children: [{ kind: "box", width: { icon: "sm" }, height: { icon: "sm" }, radius: "full" }, { kind: "text", style: "body.md", width: "medium" }] }) as const),
      ...(p.isDraft ? [{ kind: "row", gap: "xs", children: [controlGhost("md"), controlGhost("md")] } as const] : []),
    ],
  }),
  a11y: {
    role: "group",
    accessibleName: "required",
    notes: [
      "Named by its title; the steps are an ordered list. Each step's state is spoken in words before its label (Done, Running, Failed, Skipped, To do), and the count of done steps follows the title.",
    ],
  },
  examples: [
    {
      name: "Running",
      props: {
        title: "Rebuild the dashboard for phones",
        steps: [
          { id: "read", label: "Read dashboard.json and the Grid contract", status: "done" },
          { id: "grid", label: "Give the metrics row two fixed columns", status: "done" },
          { id: "values", label: "Step metric values down to heading.md", status: "running" },
          { id: "tests", label: "Add a phone-width test", status: "pending" },
        ],
      },
    },
    {
      name: "Draft",
      description: "Nothing runs until the person presses Run.",
      props: {
        title: "Audit colour contrast",
        isDraft: true,
        runLabel: "Run audit",
        steps: [
          { id: "roles", label: "Measure every colour role in both modes", description: "From resolved.json, so nothing is eyeballed." },
          { id: "report", label: "List roles under their target" },
          { id: "fix", label: "Propose a fallback for each" },
        ],
      },
    },
    {
      name: "With a failure",
      props: {
        steps: [
          { id: "a", label: "Install dependencies", status: "done" },
          { id: "b", label: "Run the native tests", status: "failed", description: "2 snapshots changed." },
          { id: "c", label: "Publish the preview", status: "skipped" },
        ],
      },
    },
  ],
})
