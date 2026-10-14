import { z } from "zod"
import { defineContract } from "../define.ts"
import { CITED_SOURCE } from "./citation.contract.ts"

export const MarkdownContract = defineContract({
  id: "dna.markdown",
  name: "Markdown",
  layer: "molecule",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Draws the Markdown an agent writes with DNA's own text styles: headings, lists, code, quotes, tables, links and citations.",
    useWhen: ["an agent's answer or summary written as Markdown", "help text or notes that arrive as Markdown"],
    avoidWhen: [
      { case: "a turn in a conversation; Message draws its text as Markdown already", use: "dna.message" },
      { case: "text you write yourself in a spec", use: "dna.text" },
    ],
  },
  props: z.object({
    text: z.string().max(40000).describe("The Markdown. No raw HTML; links other than web, mail, phone and relative ones stay as text"),
    size: z.enum(["md", "sm"]).default("md").describe("md for an answer; sm for notes, reasoning and other quiet text"),
    sources: z.array(CITED_SOURCE).max(20).optional().describe("What citations like [1] point at, in order; without it they are drawn but not linked"),
  }),
  ghost: () => ({ kind: "column", gap: "xs", children: [{ kind: "text", style: "body.md", width: "full", lines: 3 }] }),
  a11y: {
    role: "none",
    accessibleName: "none",
    notes: [
      "Headings are real headings, lists are lists and tables are tables, so screen readers can move through a long answer.",
      "A citation is a link read as Source 1 and its title.",
    ],
  },
  examples: [
    {
      name: "Answer",
      props: {
        text: "## What changed\n\nThe sidebar now **remembers** whether it was collapsed [1], and the command palette opens with `⌘K` from anywhere [2].\n\n1. Collapse the sidebar\n2. Reload the page\n   - It stays collapsed\n\n> Popovers gained one level of submenus.",
        sources: [
          { id: "1", title: "Sidebar", href: "https://example.com/kumo/sidebar", site: "kumo-ui.com" },
          { id: "2", title: "Command palette", href: "https://example.com/kumo/command-palette", site: "kumo-ui.com" },
        ],
      },
    },
    {
      name: "Code and a table",
      props: {
        text: "Add the package:\n\n```bash\npnpm add @dna/web\n```\n\n| Piece | Level |\n| --- | --- |\n| Message | compound |\n| Conversation | organism |",
      },
    },
  ],
})
