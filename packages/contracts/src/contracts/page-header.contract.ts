import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconName } from "../tokens.ts"

const Section = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1).max(24),
    icon: IconName.optional().describe("Before the label"),
    count: z.number().int().min(0).max(99999).optional().describe("A Counter after the label, such as open items"),
    isDisabled: z.boolean().default(false),
  })
  .strict()

export const PageHeaderContract = defineContract({
  id: "dna.page-header",
  name: "PageHeader",
  layer: "organism",
  status: "experimental",
  since: "0.5.0",
  platforms: ["web", "native"],
  intent: {
    purpose:
      "The top of a page: where it sits, what it is, its status and its actions, then the sections that split it. With sections, the page body is one panel per section, switched in place by line tabs under the header.",
    useWhen: ["the top of any full page or screen", "a detail page split into sibling views, such as Overview, Activity and Settings"],
    avoidWhen: [
      { case: "a titled box among others on a page", use: "dna.card" },
      { case: "views inside one part of a page, not the whole page", use: "dna.tabs" },
      { case: "steps of a flow done in order", use: "dna.tabs" },
    ],
  },
  props: z
    .object({
      title: z.string().min(1).max(80),
      eyebrow: z.string().min(1).max(32).optional().describe("A short label above the title, such as the page's type"),
      description: z.string().min(1).max(240).optional(),
      level: z.number().int().min(1).max(2).default(1).describe("The title's heading level: 1 for a page, 2 for a page inside a page"),
      back: z
        .object({ label: z.string().min(1).max(40), href: z.string().min(1) })
        .strict()
        .optional()
        .describe("A link up to the parent page, above the title"),
      sections: z.array(Section).min(2).max(6).optional().describe("Line tabs under the header; the default slot holds one panel per section"),
      defaultSection: z.string().optional().describe("The section shown first; the first enabled one when absent"),
    })
    .refine((p) => p.sections === undefined || new Set(p.sections.map((s) => s.id)).size === p.sections.length, {
      message: "Section ids must be unique",
      path: ["sections"],
    })
    .refine((p) => p.defaultSection === undefined || (p.sections ?? []).some((s) => s.id === p.defaultSection && !s.isDisabled), {
      message: "defaultSection must be the id of an enabled section",
      path: ["defaultSection"],
    }),
  slots: {
    default: {
      description: "With sections: one panel per section, in order, or none for a bar that only reports changes. Without sections, leave it empty",
      accepts: "any",
    },
    meta: { description: "Status beside the title: a badge, counter or status dot", accepts: ["dna.badge", "dna.counter", "dna.status-dot"], max: 2 },
    actions: { description: "The page's actions, primary last, and a menu for the rest", accepts: ["dna.button", "dna.menu"], max: 3 },
  },
  composition: [
    { kind: "maxMatching", description: "A page has at most one primary action in its header", slot: "actions", match: { type: "dna.button", prop: "variant", equals: "primary" }, max: 1 },
  ],
  events: { sectionChange: { description: "The user picked a section", payload: "string (the section id)" } },
  // The header's text as bars at its real sizes, the section bar as one block, then the shown section's panel.
  ghost: (p) => {
    const first = p.sections ? Math.max(0, p.sections.findIndex((s) => (p.defaultSection === undefined ? !s.isDisabled : s.id === p.defaultSection))) : 0
    return {
      kind: "column",
      gap: "md",
      children: [
        {
          kind: "column",
          gap: "xs",
          children: [
            ...(p.back ? [{ kind: "text", style: "label.md", width: "short" } as const] : []),
            ...(p.eyebrow ? [{ kind: "text", style: "label.sm", width: "word" } as const] : []),
            { kind: "text", style: "heading.lg", width: "medium" },
            ...(p.description ? [{ kind: "text", style: "body.md", width: "long", lines: 2 } as const] : []),
          ],
        },
        ...(p.sections ? [{ kind: "box", width: "fill", height: { control: "md" }, radius: "none" } as const, { kind: "slot", take: 1, from: first } as const] : []),
      ],
    }
  },
  a11y: {
    accessibleName: "none",
    keyboard: { "Arrow keys": "move between sections and show one", Home: "first section", End: "last section", Tab: "into the section's panel" },
    notes: [
      "The title is the page's heading, level 1 unless set. The header is a banner landmark only when it is the page's own top; the sections are a tab list named 'Sections'.",
      "Each section names its panel, and a count is read after its label.",
    ],
  },
  examples: [
    {
      name: "Detail page with sections",
      props: {
        back: { label: "Projects", href: "#projects" },
        eyebrow: "Project",
        title: "Northwind redesign",
        description: "New checkout and account pages, shipping in March.",
        sections: [
          { id: "overview", label: "Overview" },
          { id: "activity", label: "Activity", count: 12 },
          { id: "files", label: "Files", icon: "folder" },
          { id: "settings", label: "Settings", icon: "settings" },
        ],
      },
      slots: {
        meta: [{ type: "Badge", props: { label: "On track", tone: "success" } }],
        actions: [
          {
            type: "Menu",
            props: {
              label: "More actions",
              hideLabel: true,
              iconStart: "more-horizontal",
              variant: "secondary",
              items: [
                { id: "rename", label: "Rename", icon: "pencil" },
                { id: "archive", label: "Archive", icon: "folder" },
                { id: "delete", label: "Delete", icon: "trash", variant: "danger", separatorBefore: true },
              ],
            },
          },
          { type: "Button", props: { label: "Share", iconStart: "share" } },
          { type: "Button", props: { label: "Edit", variant: "primary", iconStart: "pencil" } },
        ],
        default: [
          { type: "Text", props: {}, slots: { default: "Everything about the project at a glance." } },
          { type: "Text", props: {}, slots: { default: "Twelve changes since yesterday." } },
          { type: "Text", props: {}, slots: { default: "Briefs, designs and exports." } },
          { type: "Text", props: {}, slots: { default: "Name, members and access." } },
        ],
      },
    },
    {
      name: "Title only",
      description: "The plainest page top: a title and a line about the page.",
      props: { title: "Settings", description: "Your account, notifications and billing." },
    },
    {
      name: "List page",
      description: "A page of many things: its count beside the title and the action that adds one.",
      props: { title: "Invoices" },
      slots: {
        meta: [{ type: "Counter", props: { value: 24, label: "invoices" } }],
        actions: [{ type: "Button", props: { label: "New invoice", variant: "primary", iconStart: "plus" } }],
      },
    },
    {
      name: "Section bar only",
      description: "Sections with no panels: the page reads the change and swaps its own body.",
      props: {
        title: "Inbox",
        defaultSection: "open",
        sections: [
          { id: "all", label: "All" },
          { id: "open", label: "Open", count: 4 },
          { id: "closed", label: "Closed" },
        ],
      },
    },
  ],
})
