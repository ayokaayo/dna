import { z } from "zod"
import { defineContract } from "../define.ts"

export const CardContract = defineContract({
  id: "dna.card",
  name: "Card",
  layer: "organism",
  status: "experimental",
  since: "0.4.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "One object in a box: a title, a line about it, its content and up to three actions. With href the whole card is a link.",
    useWhen: ["a project, file or person shown among others in a grid", "a summary that leads to a detail page"],
    avoidWhen: [
      { case: "rows in a long list", use: "dna.list-item" },
      { case: "a box with no title, around anything", use: "dna.surface" },
    ],
  },
  props: z
    .object({
      title: z.string().min(1).max(80),
      eyebrow: z.string().min(1).max(32).optional().describe("A short label above the title, such as a type or category"),
      description: z.string().min(1).max(240).optional(),
      level: z.number().int().min(2).max(4).default(3).describe("The title's heading level in the page outline"),
      href: z.string().min(1).optional().describe("Makes the whole card a link to this address; then it takes no actions"),
    }),
  slots: {
    visual: { description: "One visual above the title", accepts: ["dna.illustration", "dna.document-cover", "dna.image"], max: 1 },
    default: { description: "The card's content, under the description", accepts: "any" },
    meta: { description: "Status beside the title: a badge, counter or status dot", accepts: ["dna.badge", "dna.counter", "dna.status-dot"], max: 2 },
    actions: { description: "Buttons along the bottom, primary last, and a menu for the rest", accepts: ["dna.button", "dna.menu"], max: 3 },
  },
  composition: [
    { kind: "maxMatching", description: "A card has at most one primary action", slot: "actions", match: { type: "dna.button", prop: "variant", equals: "primary" }, max: 1 },
  ],
  encloses: true,
  // The card's box stays, so a grid of loading cards keeps its shape; inside, a title bar, the description and the content's ghosts.
  ghost: (p) => ({
    kind: "column",
    gap: "md",
    panel: true,
    children: [
      {
        kind: "column",
        gap: "2xs",
        children: [
          ...(p.eyebrow ? [{ kind: "text", style: "label.sm", width: "word" } as const] : []),
          { kind: "text", style: "heading.sm", width: "medium" },
          ...(p.description ? [{ kind: "text", style: "body.sm", width: "medium", lines: 2 } as const] : []),
        ],
      },
      { kind: "slot", take: 20 },
    ],
  }),
  a11y: {
    accessibleName: "none",
    notes: [
      "The title is a heading, so cards can be found by heading. A linked card's link is its title; the rest of the card is clickable too, but is not read twice.",
    ],
  },
  examples: [
    { name: "Document", props: { title: "Brand guidelines", description: "A template ready for your team." }, slots: { visual: [{ type: "DocumentCover", props: { brand: "Meridian", title: "Room for possibility.", footer: "Edition 01" } }] } },
    {
      name: "Project",
      props: { eyebrow: "Project", title: "Meridian redesign", description: "New checkout and account pages, shipping in March." },
      slots: {
        meta: [{ type: "Badge", props: { label: "On track", tone: "success" } }],
        actions: [
          {
            type: "Menu",
            props: {
              label: "More actions",
              hideLabel: true,
              iconStart: "more-horizontal",
              variant: "tertiary",
              items: [
                { id: "rename", label: "Rename", icon: "pencil" },
                { id: "archive", label: "Archive", icon: "folder" },
                { id: "delete", label: "Delete", icon: "trash", variant: "danger", separatorBefore: true },
              ],
            },
          },
          { type: "Button", props: { label: "Share", iconStart: "share" } },
          { type: "Button", props: { label: "Open", variant: "primary" } },
        ],
      },
    },
    {
      name: "Link card",
      description: "The whole card goes to the address; hover marks its edge.",
      props: { title: "Billing", description: "Plan, invoices and payment method.", href: "#billing" },
    },
    {
      name: "With content",
      props: { title: "Team", description: "4 members" },
      slots: {
        default: [
          {
            type: "Stack",
            props: { direction: "row", gap: "2xs" },
            slots: { default: [{ type: "Avatar", props: { name: "Vinna Garciano", size: "sm" } }, { type: "Avatar", props: { name: "Miguel Ferreira", size: "sm" } }, { type: "Avatar", props: { name: "Catalin Sendresc", size: "sm" } }] },
          },
        ],
      },
    },
  ],
})
