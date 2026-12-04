import { z } from "zod"
import { defineContract } from "../define.ts"

export const CodeBlockContract = defineContract({
  id: "dna.code-block",
  name: "CodeBlock",
  layer: "molecule",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Code in a box: its language or file name, a copy button and the code in the code font, scrolling sideways or wrapping.",
    useWhen: ["code, commands or config in an agent's answer", "a snippet in docs or settings the person may copy"],
    avoidWhen: [
      { case: "a short name inside a sentence", use: "dna.text with style code.md" },
      { case: "changes to review line by line", use: "a diff review (planned)" },
    ],
  },
  props: z.object({
    code: z.string().min(1).max(20000),
    language: z.string().min(1).max(24).optional().describe("Shown in the header: tsx, bash, json"),
    filename: z.string().min(1).max(80).optional().describe("Shown in the header instead of the language, such as src/app.tsx"),
    wrap: z.boolean().default(false).describe("Wraps long lines instead of scrolling sideways"),
    lineNumbers: z.boolean().default(false),
  }),
  events: { copy: { description: "The person copied the code. On native the app writes the clipboard (such as with expo-clipboard)", payload: "string" } },
  encloses: true,
  // The box stays; inside, three lines of code at a generic width.
  ghost: () => ({ kind: "column", gap: "none", panel: true, children: [{ kind: "text", style: "code.md", width: "medium", lines: 3 }] }),
  a11y: {
    role: "group",
    accessibleName: "none",
    notes: [
      "Named by its header (the file name or language). The copy button says Copy code, and says Copied for a moment after.",
      "Scrolling code can be reached with Tab, so it can be scrolled from the keyboard.",
    ],
  },
  examples: [
    {
      name: "Command",
      props: { language: "bash", code: "pnpm add @dna/web @dna/tokens" },
    },
    {
      name: "File",
      props: {
        filename: "src/app.tsx",
        lineNumbers: true,
        code: 'import { Button } from "@dna/web"\n\nexport function Save() {\n  return <Button label="Save" variant="primary" />\n}',
      },
    },
    {
      name: "Wrapped",
      props: { language: "json", wrap: true, code: '{ "type": "Message", "props": { "role": "assistant", "text": "A long line that wraps instead of scrolling sideways, so it reads on a phone." } }' },
    },
  ],
})
