import { z } from "zod"
import { defineContract } from "../define.ts"

export const SearchBarContract = defineContract({
  id: "dna.search-bar",
  name: "SearchBar",
  layer: "molecule",
  status: "experimental",
  since: "0.5.0",
  platforms: ["web", "native"],
  intent: {
    purpose:
      "The app's search: a field with a magnifier and its ⌘K shortcut drawn as keycaps. Pressing ⌘K (Ctrl+K off Apple) anywhere focuses it. md sits in a sidebar; lg is the large search at the top of a page, raised on a soft ring.",
    useWhen: ["searching the whole app or a large collection", "the quick search at the top of a sidebar"],
    avoidWhen: [{ case: "a search inside a form, among other fields", use: "dna.text-field" }],
  },
  props: z.object({
    label: z.string().min(1).max(40).default("Search").describe("The field's accessible name"),
    placeholder: z.string().min(1).max(60).optional().describe("Defaults to the label"),
    size: z.enum(["md", "lg"]).default("md"),
    shortcut: z.boolean().default(true).describe("⌘K focuses the field and its keycaps show. Give it to one search per page"),
    defaultValue: z.string().optional(),
  }),
  events: {
    change: { description: "The text changed", payload: "string" },
    submit: { description: "The user pressed Enter", payload: "string" },
  },
  ghost: (p) => ({ kind: "box", width: "fill", height: { control: p.size === "lg" ? "lg" : "md" }, radius: "lg" }),
  a11y: {
    role: "searchbox",
    accessibleName: "required",
    keyboard: { "⌘K / Ctrl+K": "focus the field from anywhere", Escape: "clear, then leave the field", Enter: "search" },
    notes: ["The keycaps are hidden from screen readers; the shortcut is announced as the field's keyboard shortcut instead."],
  },
  examples: [
    { name: "Sidebar search", props: { label: "Quick search", placeholder: "Quick search..." } },
    { name: "Page search", description: "The large search at the top of a page.", props: { size: "lg" } },
  ],
})
