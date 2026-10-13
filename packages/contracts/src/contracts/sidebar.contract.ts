import { z } from "zod"
import { defineContract } from "../define.ts"
import { navItemRules, SidebarItem } from "./nav-item.ts"

const Group = z
  .object({
    label: z.string().min(1).max(32).optional().describe("A small label over the group; the first group usually has none. Collapsed, it becomes a divider"),
    items: z.array(SidebarItem).min(1).max(12),
  })
  .strict()

type Groups = z.infer<typeof Group>[]
/** Every id a sidebar can mark current: its links and the pages under its sections. */
export const sidebarIds = (groups: Groups) => groups.flatMap((g) => g.items.flatMap((i) => [i.id, ...(i.items ?? []).map((s) => s.id)]))

export const SidebarContract = defineContract({
  id: "dna.sidebar",
  name: "Sidebar",
  layer: "organism",
  status: "experimental",
  since: "0.5.0",
  platforms: ["web", "native"],
  // A panel with its own fill: icon-only tertiary buttons read as part of it.
  encloses: true,
  intent: {
    purpose:
      "An app's navigation down the side, after Cloudflare's dashboard: a header bar (the account), an optional search, groups of rows with icons, counts and New or Beta tags, sections that open to show their pages along a guide line, and a bottom bar with the collapse button and room for quick actions. Collapsed, it is a rail of icons with each label in a tooltip. Inside an AppShell it becomes a drawer on narrow screens.",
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
      current: z.string().optional().describe("The id of the link or page shown; its section opens"),
      collapsible: z.boolean().default(true).describe("A button in the bottom bar collapses the sidebar to a rail of icons"),
      defaultCollapsed: z.boolean().default(false).describe("How it starts on a first visit; with rememberAs, later visits start as the user left it"),
      rememberAs: z
        .string()
        .regex(/^[a-z0-9-]{1,40}$/)
        .optional()
        .describe("Remembers collapsed or expanded between visits under this key, such as main-sidebar. Web keeps it in the browser; native in the storage the app hands in"),
      peek: z.boolean().default(false).describe("Collapsed, hovering the rail opens it over the page until the pointer leaves"),
    })
    .refine((p) => navItemRules.unique(sidebarIds(p.groups)), { message: "Item ids must be unique", path: ["groups"] })
    .refine((p) => navItemRules.current(sidebarIds(p.groups), p.current), { message: "current must be an item id", path: ["current"] })
    .refine((p) => !p.collapsible || p.groups.every((g) => g.items.every((i) => i.icon !== undefined)), {
      message: "A collapsible sidebar needs an icon on every row, since collapsed the icon is all that shows",
      path: ["groups"],
    }),
  slots: {
    header: { description: "The bar at the top, as tall as the top bar: the account or workspace switcher", accepts: ["dna.popover", "dna.menu", "dna.button", "dna.avatar", "dna.text"], max: 2 },
    search: { description: "Above the groups: the app's quick search, alone or as the trigger of a CommandPalette. Collapsed, it shows as a magnifier", accepts: ["dna.search-bar", "dna.command-palette"], max: 1 },
    footer: {
      description: "The bottom bar beside the collapse button: quick actions and short status, such as an icon button, a menu or a status dot. Hidden while collapsed",
      accepts: ["dna.button", "dna.menu", "dna.link", "dna.status-dot", "dna.badge", "dna.counter", "dna.avatar"],
      max: 3,
    },
  },
  events: {
    navigate: { description: "The user picked a link or page; the app routes instead of following href", payload: "string (the item id)" },
    collapsedChange: { description: "The user collapsed or opened the sidebar", payload: "boolean" },
  },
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
    keyboard: { Tab: "through the rows", "Enter or Space": "follow a link, or open and close a section" },
    notes: [
      "A navigation landmark of lists, one per group, each named by its small label (not a heading, so the page outline starts at the page title). The current page is marked aria-current=page; a count and a tag are read after the label.",
      "A section row is a button with aria-expanded. The collapse button says Collapse sidebar or Expand sidebar. Collapsed, every row keeps its label as its accessible name and shows it in a tooltip.",
    ],
  },
  examples: [
    {
      name: "Workspace",
      props: {
        current: "r2",
        groups: [
          {
            items: [
              { id: "home", label: "Account home", icon: "home", href: "#home" },
              { id: "recents", label: "Recents", icon: "clock", href: "#recents" },
              { id: "domains", label: "Domains", icon: "globe", href: "#domains" },
              { id: "observability", label: "Observability", icon: "eye", href: "#observability", badge: "New" },
            ],
          },
          {
            label: "Build",
            items: [
              { id: "compute", label: "Compute", icon: "grid", href: "#compute" },
              {
                id: "storage",
                label: "Storage & databases",
                icon: "folder",
                items: [
                  { id: "r2", label: "R2 Object Storage", href: "#r2" },
                  { id: "sql", label: "Postgres & MySQL", href: "#sql" },
                  { id: "kv", label: "Workers KV", href: "#kv" },
                  { id: "artifacts", label: "Artifacts", href: "#artifacts", badge: "Beta" },
                ],
              },
              { id: "images", label: "Images & Stream", icon: "image", href: "#images" },
            ],
          },
        ],
      },
      slots: {
        header: [
          {
            type: "Menu",
            props: {
              label: "Northwind",
              iconStart: "users",
              variant: "tertiary",
              items: [
                { id: "northwind", label: "Northwind" },
                { id: "atlas", label: "Atlas" },
              ],
            },
          },
        ],
        search: [{ type: "SearchBar", props: { label: "Quick search", placeholder: "Quick search..." } }],
        footer: [
          { type: "StatusDot", props: { label: "All systems normal", tone: "success" } },
          { type: "Button", props: { label: "New project", hideLabel: true, iconStart: "plus", variant: "tertiary" } },
        ],
      },
    },
  ],
})
