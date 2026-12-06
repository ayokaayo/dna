import { z } from "zod"
import { defineContract } from "../define.ts"

/** A source a citation points at: the same shape as an item in Sources. */
export const CITED_SOURCE = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1).max(120),
    href: z.string().min(1),
    site: z.string().min(1).max(60).optional().describe("Where it is from: kumo-ui.com, dashboard.json"),
  })
  .strict()

export const CitationContract = defineContract({
  id: "dna.citation",
  name: "Citation",
  layer: "atom",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A small numbered mark inside an answer's text that points at the source a claim came from.",
    useWhen: ["after a claim in an agent's answer, written as [1] in its Markdown", "in any text that cites numbered sources listed under it"],
    avoidWhen: [
      { case: "the list of sources itself", use: "dna.sources" },
      { case: "a link that is part of the sentence", use: "dna.link" },
    ],
  },
  props: z.object({
    n: z.number().int().min(1).max(999).describe("The source's number, as in the Sources list"),
    title: z.string().min(1).max(120).optional().describe("The source's title; it becomes part of the accessible name"),
    href: z.string().min(1).optional().describe("Where the source is; without it the mark is drawn but not a link"),
  }),
  ghost: () => ({ kind: "box", width: { width: "word", style: "label.sm", pad: "3xs" }, height: { lines: 1, style: "label.sm" }, radius: "sm" }),
  a11y: {
    role: "link",
    accessibleName: "required",
    notes: [
      "A link named by its source's title (or Source 2 when there is none), so a screen reader hears what the claim rests on.",
      "Without an href it is drawn as the same mark but is not a link, such as a file the person attached.",
    ],
  },
  examples: [
    { name: "Linked", props: { n: 1, title: "Sidebar", href: "https://example.com/kumo/sidebar" } },
  ],
})
