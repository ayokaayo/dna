import { z } from "zod"
import { defineContract } from "../define.ts"
import { NavItem, navItemRules } from "./nav-item.ts"

const Group = z
  .object({
    label: z.string().min(1).max(32).optional().describe("A small heading over the group; the first group usually has none"),
    items: z.array(NavItem).min(1).max(12),
  })
  .strict()

export const SidebarContract = defineContract({
  id: "dna.sidebar",
  name: "Sidebar",
  layer: "organism",
  status: "experimental",
  since: "0.5.0",
  platforms: ["web", "native"],
  // A bar or panel with its own fill: icon-only tertiary buttons read as part of it.
  encloses: true,
  intent: {
    purpose: "An app's navigation down the side: groups of links with icons and counts, the current page marked. Inside an AppShell it becomes a drawer on narrow screens.",
    useWhen: ["an app with more than five sections, or sections in groups", "the main navigation of a tool used all day"],
    avoidWhen: [
      { case: "five or fewer top-level sections", use: "dna.top-nav" },
      { case: "views of one page", use: "dna.tabs" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(40).default("Main").describe("Names the navigation landmark for screen readers"),
      groups: z.array(Group).min(1).max(6),
      current: z.string().optional().describe("The id of the item for the page shown"),
    })
    .refine((p) => navItemRules.unique(p.groups.flatMap((g) => g.items.map((i) => i.id))), { message: "Item ids must be unique", path: ["groups"] })
    .refine((p) => navItemRules.current(p.groups.flatMap((g) => g.items.map((i) => i.id)), p.current), { message: "current must be an item id", path: ["current"] }),
  slots: {
    footer: { description: "Pinned to the bottom: an account row, a help link or a button", accepts: ["dna.list-item", "dna.link", "dna.button", "dna.menu"], max: 2 },
  },
  events: { navigate: { description: "The user picked an item; the app routes instead of following href", payload: "string (the item id)" } },
  // A column of rows, one per item: links are not drawn while the page loads, since a loading region is hidden from screen readers.
  ghost: (p) => ({
    kind: "column",
    gap: "md",
    inset: { x: "sm", y: "sm" },
    children: p.groups.map((g) => ({
      kind: "column",
      gap: "3xs",
      children: [
        ...(g.label ? [{ kind: "text", style: "label.sm", width: "word" } as const] : []),
        ...g.items.map(
          () => ({ kind: "row", gap: "xs", align: "center", inset: { x: "sm", y: "none" }, minHeight: { control: "md" }, children: [{ kind: "text", style: "label.md", width: "short" }] }) as const,
        ),
      ],
    })),
  }),
  a11y: {
    role: "navigation",
    accessibleName: "required",
    notes: ["A navigation landmark of lists, one per group, each named by its small label (not a heading, so the page outline starts at the page title). The current item is marked aria-current=page. A count is read after its label."],
  },
  examples: [
    {
      name: "Workspace",
      props: {
        current: "projects",
        groups: [
          {
            items: [
              { id: "home", label: "Home", icon: "home", href: "#home" },
              { id: "projects", label: "Projects", icon: "folder", href: "#projects", count: 14 },
              { id: "inbox", label: "Inbox", icon: "mail", href: "#inbox", count: 3 },
              { id: "calendar", label: "Calendar", icon: "calendar", href: "#calendar" },
            ],
          },
          {
            label: "Studio",
            items: [
              { id: "team", label: "Team", icon: "users", href: "#team" },
              { id: "invoices", label: "Invoices", icon: "file", href: "#invoices" },
              { id: "settings", label: "Settings", icon: "settings", href: "#settings" },
            ],
          },
        ],
      },
      slots: { footer: [{ type: "ListItem", props: { avatar: { name: "Miguel" }, title: "Miguel", description: "Founder", href: "#account" } }] },
    },
  ],
})
