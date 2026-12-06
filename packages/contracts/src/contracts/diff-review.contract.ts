import { z } from "zod"
import { defineContract } from "../define.ts"
import { controlGhost } from "../ghost.ts"

const Line = z
  .object({
    kind: z.enum(["context", "add", "remove"]).describe("context: unchanged. add: the agent adds it. remove: the agent takes it out"),
    text: z.string().max(400),
  })
  .strict()

const Hunk = z
  .object({
    id: z.string().min(1).max(40),
    header: z.string().min(1).max(80).optional().describe("Where the change sits, such as a function name or Lines 12 to 20"),
    lines: z.array(Line).min(1).max(80),
    decision: z.enum(["pending", "accepted", "rejected"]).default("pending"),
  })
  .strict()

const DiffFile = z
  .object({
    path: z.string().min(1).max(160),
    hunks: z.array(Hunk).min(1).max(12),
  })
  .strict()

export type DiffLineKind = z.infer<typeof Line>["kind"]

export const DiffReviewContract = defineContract({
  id: "dna.diff-review",
  name: "DiffReview",
  layer: "compound",
  status: "experimental",
  since: "0.7.0",
  platforms: ["web", "native"],
  intent: {
    purpose:
      "Human in the loop for edits: the changes an agent proposes, file by file, each change shown as lines added and removed, and accepted or rejected one at a time or all at once. Until every change is decided, nothing is final.",
    useWhen: ["an agent proposes edits to code, a document or a configuration", "a person should keep some of an agent's changes and drop others"],
    avoidWhen: [
      { case: "one action to allow or not, with no lines to review", use: "dna.approval-request" },
      { case: "code to read, not decide on", use: "dna.code-block" },
    ],
  },
  props: z.object({
    title: z.string().min(1).max(80).describe("What the changes do, as a verb phrase: Make the metrics grid reflow"),
    description: z.string().min(1).max(240).optional(),
    files: z.array(DiffFile).min(1).max(8),
    acceptLabel: z.string().min(1).max(24).default("Accept"),
    rejectLabel: z.string().min(1).max(24).default("Reject"),
    isLocked: z
      .boolean()
      .default(false)
      .describe("The decisions are final, such as once the agent has moved on: outcomes show without Undo, and undecided changes take no decision"),
  }),
  events: {
    decide: { description: "A change was accepted or rejected, or its decision undone", payload: '{ hunkId: string, decision: "pending" | "accepted" | "rejected" }' },
  },
  slots: {},
  encloses: true,
  ghost: () => ({
    kind: "column",
    gap: "md",
    panel: true,
    children: [
      { kind: "text", style: "heading.sm", width: "medium" },
      { kind: "box", width: "fill", height: { lines: 4, style: "code.md", pad: "md" }, radius: "md" },
      { kind: "row", gap: "xs", children: [controlGhost("sm"), controlGhost("sm")] },
    ],
  }),
  a11y: {
    role: "group",
    accessibleName: "required",
    notes: [
      "Named by its title. Each change is a group named by its place (Change 2 of 3, in src/grid.ts), and each line says Added or Removed in words; colour and the + and − signs are never the only cue.",
      "Accept and Reject are ordinary buttons on every change; a decision is announced and can be undone.",
    ],
  },
  examples: [
    {
      name: "Two changes",
      props: {
        title: "Make the metrics grid reflow",
        description: "Two columns on phones, four from the medium size class.",
        files: [
          {
            path: "examples/screens/dashboard.json",
            hunks: [
              {
                id: "grid",
                header: "Metrics grid",
                lines: [
                  { kind: "context", text: '"type": "Grid",' },
                  { kind: "remove", text: '"props": { "columns": 4 },' },
                  { kind: "add", text: '"props": { "columns": { "base": 2, "medium": 4 } },' },
                ],
              },
              {
                id: "gap",
                lines: [
                  { kind: "remove", text: '"gap": "md"' },
                  { kind: "add", text: '"gap": "sm"' },
                ],
                decision: "accepted",
              },
            ],
          },
        ],
      },
    },
    {
      name: "Locked",
      description: "The agent has moved on: the outcomes stay, the buttons go.",
      props: {
        title: "Bump the version",
        isLocked: true,
        files: [
          {
            path: "package.json",
            hunks: [
              { id: "version", lines: [{ kind: "remove", text: '"version": "2.4.1",' }, { kind: "add", text: '"version": "2.5.0",' }], decision: "accepted" },
              { id: "notice", lines: [{ kind: "add", text: '"notice": "Rolls out today"' }], decision: "rejected" },
            ],
          },
        ],
      },
    },
  ],
})
