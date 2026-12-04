import { z } from "zod"
import { defineContract } from "../define.ts"

export const AttachmentContract = defineContract({
  id: "dna.attachment",
  name: "Attachment",
  layer: "molecule",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A file going to or coming from an agent: its kind, name and size, upload progress, and Remove while it can still be taken back.",
    useWhen: ["files added to a prompt, in the composer's attachments", "files in a message"],
    avoidWhen: [{ case: "a file in a list of a project's files", use: "dna.list-item" }],
  },
  props: z.object({
    name: z.string().min(1).max(120),
    kind: z.enum(["file", "image", "code", "data"]).default("file").describe("Picks the icon"),
    size: z.string().min(1).max(16).optional().describe("Formatted by the app: 24 KB"),
    status: z.enum(["ready", "uploading", "error"]).default("ready"),
    progress: z.number().min(0).max(100).optional().describe("Percent uploaded, while uploading"),
    error: z.string().min(1).max(80).optional(),
    removable: z.boolean().default(false),
  }),
  events: { remove: { description: "Remove pressed" } },
  encloses: true,
  ghost: () => ({ kind: "box", width: { width: "medium", style: "label.md", pad: "xl" }, height: { control: "lg" }, radius: "md" }),
  a11y: {
    role: "group",
    accessibleName: "required",
    notes: ["Named by the file name; size, progress and errors follow in words. Remove is named Remove and the file's name."],
  },
  examples: [
    { name: "File", props: { name: "Q3-report.pdf", size: "1.2 MB", removable: true } },
    { name: "Uploading", props: { name: "screenshot.png", kind: "image", status: "uploading", progress: 40, removable: true } },
    { name: "Failed", props: { name: "export.csv", kind: "data", status: "error", error: "Over the 20 MB limit", removable: true } },
  ],
})
