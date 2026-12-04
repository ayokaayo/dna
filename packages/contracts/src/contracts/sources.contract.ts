import { z } from "zod"
import { defineContract } from "../define.ts"

export const SourcesContract = defineContract({
  id: "dna.sources",
  name: "Sources",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "What an answer drew on: numbered links with their site, so a claim can be checked.",
    useWhen: ["under an answer built from web pages, files or records"],
    avoidWhen: [{ case: "links that are part of the answer itself", use: "dna.link" }],
  },
  props: z.object({
    label: z.string().min(1).max(40).default("Sources"),
    items: z
      .array(
        z
          .object({
            id: z.string().min(1),
            title: z.string().min(1).max(120),
            href: z.string().min(1),
            site: z.string().min(1).max(60).optional().describe("Where it is from: kumo-ui.com, dashboard.json"),
          })
          .strict(),
      )
      .min(1)
      .max(20),
  }),
  ghost: (p) => ({ kind: "column", gap: "xs", children: [{ kind: "text", style: "label.sm", width: "word" }, ...p.items.map(() => ({ kind: "text", style: "body.sm", width: "medium" }) as const)] }),
  a11y: {
    role: "list",
    accessibleName: "required",
    notes: ["A list named by its label. Each source is a link read as its title then its site; the number is drawn, since the list already counts."],
  },
  examples: [
    {
      name: "Web",
      props: {
        items: [
          { id: "1", title: "Sidebar", href: "https://example.com/kumo/sidebar", site: "kumo-ui.com" },
          { id: "2", title: "Navigation patterns", href: "https://example.com/patterns/navigation", site: "example.com" },
          { id: "3", title: "workspace.json", href: "#workspace", site: "examples/screens" },
        ],
      },
    },
  ],
})
