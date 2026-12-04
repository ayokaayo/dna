import { z } from "zod"
import { defineContract } from "../define.ts"

export const ToolCallContract = defineContract({
  id: "dna.tool-call",
  name: "ToolCall",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "One tool an agent used, in a line: what it did, its state and how long it took. Opened, it shows the input and the output.",
    useWhen: ["each tool call in an agent's turn, above its answer", "an activity log of what an agent did"],
    avoidWhen: [
      { case: "a tool call that waits for the person's permission", use: "dna.approval-request" },
      { case: "the agent's own reasoning", use: "dna.reasoning" },
    ],
  },
  props: z.object({
    name: z.string().min(1).max(60).describe("The tool's name, in the code font: search_web, read_file"),
    title: z.string().min(1).max(120).optional().describe("What it did, in words: Searched the web for Kumo sidebar"),
    status: z.enum(["running", "done", "error", "denied"]).default("done"),
    input: z.string().max(20000).optional().describe("The arguments, usually JSON"),
    output: z.string().max(20000).optional().describe("The result, shortened by the app if long"),
    error: z.string().min(1).max(240).optional(),
    duration: z.string().min(1).max(12).optional().describe("Formatted: 1.2s"),
    defaultExpanded: z.boolean().default(false),
  }),
  events: { toggle: { description: "Opened or closed", payload: "boolean" } },
  ghost: () => ({ kind: "row", gap: "xs", align: "center", children: [{ kind: "box", width: { icon: "sm" }, height: { icon: "sm" }, radius: "sm" }, { kind: "text", style: "label.md", width: "medium" }] }),
  a11y: {
    role: "group",
    accessibleName: "required",
    notes: ["Named by its title, or its tool name. The line is a disclosure button (expanded or not); its state is spoken in words, not by the icon."],
  },
  examples: [
    { name: "Done", props: { name: "search_web", title: "Searched the web for Kumo sidebar", duration: "1.2s", input: '{ "query": "kumo sidebar collapse" }', output: "5 results" } },
    { name: "Running", props: { name: "read_file", title: "Reading dashboard.json", status: "running" } },
    { name: "Open", props: { name: "run_tests", status: "error", error: "2 tests failed", defaultExpanded: true, input: '{ "package": "@dna/native" }', output: "FAIL test/conformance.test.tsx\n  ✕ Metric renders (12 ms)" } },
  ],
})
