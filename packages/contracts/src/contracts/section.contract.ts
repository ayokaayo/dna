import { z } from "zod"
import { defineContract } from "../define.ts"

export const SectionContract = defineContract({
  id: "dna.section",
  name: "Section",
  layer: "organism",
  status: "experimental",
  since: "0.5.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A titled part of a page: a heading, a line about it, up to two actions beside the heading, then its content. Unboxed, so it groups without adding a frame.",
    useWhen: ["a block of a page with its own heading, such as Recent activity or Members", "a group of settings under one heading"],
    avoidWhen: [
      { case: "the top of the page", use: "dna.page-header" },
      { case: "one object in a box among others", use: "dna.card" },
      { case: "a heading with nothing under it", use: "dna.text" },
    ],
  },
  props: z.object({
    title: z.string().min(1).max(80),
    description: z.string().min(1).max(240).optional(),
    level: z.number().int().min(2).max(4).default(2).describe("The heading level in the page outline: 2 under a page header, 3 inside another section"),
  }),
  slots: {
    default: { description: "The section's content", accepts: "any" },
    actions: { description: "Beside the heading: a link such as View all, a button or a menu", accepts: ["dna.button", "dna.menu", "dna.link"], max: 2 },
  },
  composition: [
    { kind: "maxMatching", description: "A section heading carries no primary action; that belongs to the page header", slot: "actions", match: { type: "dna.button", prop: "variant", equals: "primary" }, max: 0 },
  ],
  // The heading as a bar, the description when there is one, then the content's ghosts.
  ghost: (p) => ({
    kind: "column",
    gap: "sm",
    children: [
      { kind: "column", gap: "2xs", children: [{ kind: "text", style: "heading.sm", width: "short" }, ...(p.description ? [{ kind: "text", style: "body.sm", width: "long" } as const] : [])] },
      { kind: "slot", take: 20 },
    ],
  }),
  a11y: {
    role: "region",
    accessibleName: "required",
    notes: ["A landmark region named by its heading, so it can be reached by heading or by landmark."],
  },
  examples: [
    {
      name: "With a link",
      props: { title: "Recent activity" },
      slots: {
        actions: [{ type: "Link", props: { label: "View all", href: "#activity", style: "label.md" } }],
        default: [
          {
            type: "List",
            props: { label: "Recent activity" },
            slots: {
              default: [
                { type: "ListItem", props: { avatar: { name: "Vinna Garciano" }, title: "Vinna Garciano", description: "Approved the checkout flow", meta: "2h ago" } },
                { type: "ListItem", props: { avatar: { name: "Catalin Sendresc" }, title: "Catalin Sendresc", description: "Uploaded Payment states.fig", meta: "5h ago" } },
              ],
            },
          },
        ],
      },
    },
    {
      name: "Settings group",
      props: { title: "Notifications", description: "Choose what reaches your inbox." },
      slots: {
        default: [
          { type: "Switch", props: { label: "Mentions", defaultSelected: true } },
          { type: "Switch", props: { label: "Weekly summary" } },
        ],
      },
    },
  ],
})
