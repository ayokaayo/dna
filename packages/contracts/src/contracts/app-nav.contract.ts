import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconName } from "../tokens.ts"

const NavItem = z
  .object({
    id: z.string().min(1).max(40),
    label: z.string().min(1).max(32),
    icon: IconName.describe("Shown always; the only thing shown when the nav is collapsed"),
    href: z.string().min(1).optional().describe("Where it goes; without one the item fires navigate"),
    count: z.number().int().min(0).optional().describe("A count after the label, such as open incidents"),
    isDisabled: z.boolean().default(false),
  })
  .strict()

const NavGroup = z
  .object({
    id: z.string().min(1).max(40),
    label: z.string().min(1).max(32).optional().describe("A small heading over the group; the first group usually has none"),
    items: z.array(NavItem).min(1).max(12),
  })
  .strict()

export const AppNavContract = defineContract({
  id: "dna.app-nav",
  name: "AppNav",
  layer: "organism",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web"],
  intent: {
    purpose:
      "The app's sidebar: the product's name, then its places in groups, each an icon and a label with an optional count, the current one marked. Collapsed it shows icons only and names them in a hint.",
    useWhen: ["moving between an app's main places, such as Roster, Incidents and Staff"],
    avoidWhen: [
      { case: "sections inside one page", use: "dna.page-header (sections) or dna.tabs" },
      { case: "a few actions", use: "dna.menu" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(40).default("Main").describe("Names the navigation landmark"),
      product: z.object({ name: z.string().min(1).max(32), detail: z.string().min(1).max(40).optional() }).strict().describe("The name at the top, with an optional second line such as the ward"),
      groups: z.array(NavGroup).min(1).max(6),
      current: z.string().optional().describe("The id of the item for the page shown"),
      collapsed: z.boolean().default(false).describe("Icons only"),
    })
    .refine((p) => new Set(p.groups.flatMap((g) => g.items.map((i) => i.id))).size === p.groups.flatMap((g) => g.items).length, {
      message: "Item ids must be unique across groups",
      path: ["groups"],
    })
    .refine((p) => p.current === undefined || p.groups.some((g) => g.items.some((i) => i.id === p.current)), {
      message: "current must name an item",
      path: ["current"],
    }),
  slots: {
    footer: { description: "Pinned to the bottom: the signed-in person or a settings control", accepts: ["dna.avatar", "dna.button", "dna.menu", "dna.list-item"], max: 2 },
  },
  events: { navigate: { description: "The user picked an item", payload: "string (the item id)" } },
  ghost: (p) => ({
    kind: "column",
    gap: "xs",
    inset: { x: "sm", y: "md" },
    children: [
      { kind: "text", style: "heading.sm", width: "short" },
      ...Array.from({ length: Math.min(p.groups.reduce((n, g) => n + g.items.length, 0), 8) }, () =>
        p.collapsed
          ? ({ kind: "box", width: { control: "md" }, height: { control: "md" }, radius: "md" } as const)
          : ({ kind: "box", width: "fill", height: { control: "md" }, radius: "md" } as const),
      ),
    ],
  }),
  a11y: {
    role: "navigation",
    accessibleName: "optional",
    keyboard: { Tab: "moves through the items", Enter: "follows the item" },
    notes: ["The current item has aria-current=page.", "Collapsed, each item keeps its label as its accessible name and shows it in a hint on hover and focus.", "A count is read after the label."],
  },
  examples: [
    {
      name: "Bloc",
      props: {
        product: { name: "Bloc", detail: "Ward 4B · Hospital del Mar" },
        current: "roster",
        groups: [
          {
            id: "plan",
            items: [
              { id: "roster", label: "Roster", icon: "calendar", href: "#roster" },
              { id: "incidents", label: "Incidents", icon: "alert-triangle", href: "#incidents", count: 3 },
              { id: "staff", label: "Staff", icon: "users", href: "#staff" },
            ],
          },
          { id: "more", label: "Settings", items: [{ id: "rules", label: "Rules", icon: "sliders", href: "#rules" }, { id: "settings", label: "Settings", icon: "settings", href: "#settings" }] },
        ],
      },
      slots: { footer: [{ type: "ListItem", props: { title: "Marta Roig", description: "Supervisor" } }] },
    },
    {
      name: "Collapsed",
      props: {
        product: { name: "Bloc" },
        collapsed: true,
        current: "incidents",
        groups: [
          {
            id: "plan",
            items: [
              { id: "roster", label: "Roster", icon: "calendar", href: "#roster" },
              { id: "incidents", label: "Incidents", icon: "alert-triangle", href: "#incidents", count: 3 },
              { id: "staff", label: "Staff", icon: "users", href: "#staff" },
            ],
          },
        ],
      },
    },
  ],
})
