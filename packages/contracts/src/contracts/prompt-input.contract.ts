import { z } from "zod"
import { defineContract } from "../define.ts"

export const PromptInputContract = defineContract({
  id: "dna.prompt-input",
  name: "PromptInput",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Where the person writes to an agent: a field that grows with the text, a row of tools, and Send, which turns into Stop while the agent answers.",
    useWhen: ["the bottom of a conversation", "a quick prompt in a panel or an empty page"],
    avoidWhen: [
      { case: "a form field that is not sent to an agent", use: "dna.text-area" },
      { case: "searching or jumping to a page", use: "dna.command-palette" },
    ],
  },
  props: z.object({
    label: z.string().min(1).max(60).default("Message").describe("The field's accessible name; hidden, since the placeholder and the context say it"),
    placeholder: z.string().min(1).max(80).default("Ask anything"),
    defaultValue: z.string().max(20000).optional(),
    hint: z.string().min(1).max(160).optional().describe("A line under the box, such as a reminder that agents make mistakes"),
    isStreaming: z.boolean().default(false).describe("The agent is answering: Send becomes Stop, and the field still takes the next message"),
    isDisabled: z.boolean().default(false),
    allowAttachments: z.boolean().default(false).describe("Shows an Attach button that fires attach; the app opens its own picker"),
    maxRows: z.number().int().min(2).max(20).default(8).describe("Lines the field grows to before it scrolls"),
    submitOn: z.enum(["enter", "mod-enter"]).default("enter").describe("enter: Enter sends and Shift+Enter breaks the line. mod-enter: ⌘/Ctrl+Enter sends, for long prompts"),
  }),
  events: {
    submit: { description: "Send pressed or the send key: the trimmed text. The field then clears", payload: "string" },
    stop: { description: "Stop pressed while streaming" },
    change: { description: "The text changed", payload: "string" },
    attach: { description: "Attach pressed" },
  },
  slots: {
    attachments: { description: "Files added to the prompt, above the field", accepts: ["dna.attachment"], max: 10 },
    tools: { description: "Controls at the start of the toolbar: a model Select, a Menu of tools, a toggle, a compact ContextMeter", accepts: ["dna.button", "dna.menu", "dna.select", "dna.switch", "dna.context-meter"], max: 3 },
  },
  encloses: true,
  ghost: () => ({ kind: "box", width: "fill", height: { lines: 3, style: "body.md", pad: "sm" }, radius: "md" }),
  a11y: {
    role: "textbox",
    accessibleName: "required",
    keyboard: { Enter: "send (with submitOn enter)", "Shift+Enter": "new line", "Mod+Enter": "send (either setting)", Escape: "stop while streaming" },
    notes: ["Send is disabled while the field is empty. While streaming, Stop is the button and Escape also stops."],
  },
  examples: [
    { name: "Empty", props: {} },
    { name: "With tools", props: { allowAttachments: true, hint: "Agents can make mistakes. Check important details." }, slots: { tools: [{ type: "Select", props: { label: "Model", hideLabel: true, size: "sm", defaultValue: "fast", options: [{ value: "fast", label: "Fast" }, { value: "deep", label: "Deep" }] } }] } },
    {
      name: "With files",
      props: { allowAttachments: true, defaultValue: "Summarise these" },
      slots: { attachments: [{ type: "Attachment", props: { name: "Q3-report.pdf", size: "1.2 MB", removable: true } }, { type: "Attachment", props: { name: "chart.png", kind: "image", status: "uploading", progress: 60, removable: true } }] },
    },
    { name: "Streaming", props: { isStreaming: true, placeholder: "Reply to DNA" } },
  ],
})
