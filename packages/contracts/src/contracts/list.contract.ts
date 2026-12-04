import { z } from "zod"
import { defineContract } from "../define.ts"

export const ListContract = defineContract({
  id: "dna.list",
  name: "List",
  layer: "compound",
  status: "experimental",
  since: "0.4.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A column of ListItems with one line between rows, in a box or flush with the page.",
    useWhen: ["files, people, messages or settings", "search results"],
    avoidWhen: [
      { case: "objects with images or several actions each", use: "dna.card in a dna.grid" },
      { case: "nothing to show yet", use: "dna.empty-state" },
    ],
  },
  props: z.object({
    label: z.string().min(1).max(60).describe("Names the list for screen readers"),
    boxed: z.boolean().default(true).describe("Draws the list in a box; false lays it flush on the page"),
  }),
  slots: {
    default: { description: "The rows", accepts: ["dna.list-item"], required: true, min: 1 },
  },
  encloses: true,
  // The list's box and lines stay; each row draws its own ghost.
  ghost: () => ({ kind: "frame" }),
  a11y: { role: "list", accessibleName: "required", notes: ["Announced as a list with its number of items."] },
  examples: [
    {
      name: "Files",
      props: { label: "Recent files" },
      slots: {
        default: [
          { type: "ListItem", props: { icon: "file", title: "Q3 report.pdf", description: "Shared by Vinna Garciano", meta: "2.4 MB" } },
          { type: "ListItem", props: { icon: "image", title: "Hero banner.png", description: "Edited yesterday", meta: "860 KB" } },
          { type: "ListItem", props: { icon: "folder", title: "Brand assets", meta: "24 files", href: "#brand" } },
        ],
      },
    },
    {
      name: "Flush",
      props: { label: "Team", boxed: false },
      slots: {
        default: [
          { type: "ListItem", props: { avatar: { name: "Vinna Garciano" }, title: "Vinna Garciano", description: "Design", href: "#vinna" } },
          { type: "ListItem", props: { avatar: { name: "Catalin Sendresc" }, title: "Catalin Sendresc", description: "Engineering", href: "#catalin" } },
        ],
      },
    },
  ],
})
