import { z } from "zod"
import { catalog } from "@dna/contracts"
import { guardJson, requireWorkspace, type Workspace } from "./workspace.ts"

const RequestSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(6000) }).strict()).max(20),
  workspace: z.unknown(), revision: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  component: z.string().refine(name => Object.hasOwn(catalog, name)).optional(),
}).strict()
export type AssistantRequest = Omit<z.infer<typeof RequestSchema>, "workspace"> & { workspace: Workspace }
export const ReplySchema = z.object({
  message: z.string().min(1).max(6000), action: z.enum(["answer", "propose", "audit"]),
  title: z.string().max(80), screenJson: z.string().max(180000), themeJson: z.string().max(16000),
}).strict()
export type AssistantReply = z.infer<typeof ReplySchema>
// The provider accepts structural JSON Schema, while the host enforces all bounds.
// See https://platform.claude.com/docs/en/build-with-claude/structured-outputs
export const replyJsonSchema = {
  type: "object", additionalProperties: false,
  properties: {
    message: { type: "string", description: "1–6000 characters" },
    action: { type: "string", enum: ["answer", "propose", "audit"] },
    title: { type: "string", description: "At most 80 characters" },
    screenJson: { type: "string", description: "Complete screen JSON, at most 180000 characters; empty to preserve screen" },
    themeJson: { type: "string", description: "Complete theme JSON, at most 16000 characters; empty to preserve theme" },
  },
  required: ["message", "action", "title", "screenJson", "themeJson"],
}
export function parseRequest(input: unknown): AssistantRequest {
  guardJson(input)
  const parsed = RequestSchema.parse(input)
  return { ...parsed, workspace: requireWorkspace(parsed.workspace) }
}
export function parseReply(input: unknown): AssistantReply {
  guardJson(input)
  return ReplySchema.parse(input)
}
export function resolveReply(input: unknown, current: Workspace): { reply: AssistantReply; workspace?: Workspace } {
  const reply = parseReply(input)
  if (reply.action !== "propose") {
    if (reply.screenJson || reply.themeJson) throw new Error("An answer or audit cannot contain changes.")
    return { reply }
  }
  if (!reply.screenJson && !reply.themeJson) throw new Error("The proposal contains no changes.")
  const workspace = requireWorkspace({
    version: 1,
    screen: reply.screenJson ? JSON.parse(reply.screenJson) as unknown : current.screen,
    theme: reply.themeJson ? JSON.parse(reply.themeJson) as unknown : current.theme,
  })
  return { reply, workspace }
}
