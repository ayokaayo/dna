import { z } from "zod"
import { defineContract, type ContractId } from "../define.ts"
import { controlGhost } from "../ghost.ts"

/** What an approval can show of the action it asks about: the command, the change, the rows it will touch. */
export const APPROVAL_PREVIEW: ContractId[] = ["dna.code-block", "dna.text", "dna.stack", "dna.list", "dna.table", "dna.badge", "dna.link"]

export const ApprovalRequestContract = defineContract({
  id: "dna.approval-request",
  name: "ApprovalRequest",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Human in the loop: an agent asks before it acts. It says what it will do, where and how risky it is, shows a preview, and waits for Approve or Deny; once decided it records who decided.",
    useWhen: [
      "an agent is about to do something with side effects: send, delete, pay, deploy, write outside its sandbox",
      "a tool the person has not allowed yet",
    ],
    avoidWhen: [
      { case: "the agent needs information, not permission", use: "dna.agent-question" },
      { case: "a whole multi-step plan to approve before it runs", use: "dna.plan" },
      { case: "a confirmation the person started themselves", use: "dna.dialog" },
    ],
  },
  props: z.object({
    title: z.string().min(1).max(80).describe("The action, as a verb phrase: Send 3 emails, Delete the staging database"),
    description: z.string().min(1).max(240).optional().describe("Why the agent wants to do it, or what follows"),
    details: z
      .array(z.object({ label: z.string().min(1).max(24), value: z.string().min(1).max(120) }).strict())
      .max(6)
      .optional()
      .describe("Facts about the action, such as Tool: send_email, To: 3 people"),
    risk: z.enum(["low", "medium", "high"]).default("medium").describe("high: red, and Approve becomes a danger button"),
    status: z.enum(["pending", "approved", "denied", "expired"]).default("pending").describe("Once decided the buttons give way to the outcome"),
    decidedBy: z.string().min(1).max(60).optional().describe("Who approved or denied it, shown with the outcome"),
    approveLabel: z.string().min(1).max(24).default("Approve"),
    denyLabel: z.string().min(1).max(24).default("Deny"),
    allowRemember: z.boolean().default(false).describe("Offers Don't ask again for this tool; its choice comes with approve"),
  }),
  events: {
    approve: { description: "Approved", payload: "{ remember: boolean }" },
    deny: { description: "Denied" },
  },
  slots: {
    default: { description: "A preview of what will happen: the command, the message, the rows", accepts: APPROVAL_PREVIEW, max: 2 },
  },
  encloses: true,
  ghost: (p) => ({
    kind: "column",
    gap: "md",
    panel: true,
    children: [
      { kind: "text", style: "heading.sm", width: "medium" },
      ...(p.description ? [{ kind: "text", style: "body.sm", width: "medium", lines: 2 } as const] : []),
      { kind: "slot", take: 2 },
      ...(p.status === "pending" ? [{ kind: "row", gap: "xs", children: [controlGhost("md"), controlGhost("md")] } as const] : []),
    ],
  }),
  a11y: {
    role: "group",
    accessibleName: "required",
    notes: [
      "Named by its title, and its risk is spoken in words (High risk), not by colour alone.",
      "Approve and Deny are ordinary buttons; nothing is approved by default or by Enter alone. Once decided, the outcome is announced politely.",
    ],
  },
  examples: [
    {
      name: "Send emails",
      props: {
        title: "Send 3 emails",
        description: "The weekly status to the Northwind team.",
        details: [
          { label: "Tool", value: "send_email" },
          { label: "To", value: "Vinna Garciano, Catalin Sendresc, Norma Torres" },
        ],
        allowRemember: true,
      },
    },
    {
      name: "High risk",
      props: { title: "Delete the staging database", risk: "high", approveLabel: "Delete", details: [{ label: "Target", value: "northwind-staging" }] },
      slots: { default: [{ type: "CodeBlock", props: { language: "sql", code: "DROP DATABASE northwind_staging;" } }] },
    },
    { name: "Approved", props: { title: "Merge pull request #42", risk: "low", status: "approved", decidedBy: "Miguel Ferreira" } },
    { name: "Denied", props: { title: "Post to #general", status: "denied", decidedBy: "Vinna Garciano" } },
  ],
})
