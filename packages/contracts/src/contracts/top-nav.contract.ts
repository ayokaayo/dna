import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconName } from "../tokens.ts"
import { NavItem, navItemRules } from "./nav-item.ts"

export const TopNavContract = defineContract({
  id: "dna.top-nav",
  name: "TopNav",
  layer: "organism",
  status: "experimental",
  since: "0.5.0",
  platforms: ["web", "native"],
  // A bar or panel with its own fill: icon-only tertiary buttons read as part of it.
  encloses: true,
  intent: {
    purpose:
      "The bar along the top of an app, as tall as a sidebar's header so their lines meet: the product's name or the current section's title, up to five top-level links with the current one underlined, and actions at the end such as Ask AI, support and the account. On narrow screens the links move to a row that scrolls.",
    useWhen: ["the top of every screen in an app", "five or fewer top-level sections"],
    avoidWhen: [
      { case: "many sections, or sections in groups", use: "dna.sidebar" },
      { case: "the title and actions of one page", use: "dna.page-header" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(40).default("Main").describe("Names the navigation landmark for screen readers"),
      brand: z.object({ name: z.string().min(1).max(32), href: z.string().min(1), icon: IconName.optional().describe("An optional product mark beside the name") }).strict().optional().describe("The product's name, linking home. Beside a sidebar the sidebar's header usually carries it instead"),
      title: z.string().min(1).max(60).optional().describe("The section the user is in, such as R2 Object Storage; plain text, not a heading"),
      items: z.array(NavItem).max(5).default([]),
      current: z.string().optional().describe("The id of the item for the page shown"),
    })
    .refine((p) => navItemRules.unique(p.items.map((i) => i.id)), { message: "Item ids must be unique", path: ["items"] })
    .refine((p) => navItemRules.current(p.items.map((i) => i.id), p.current), { message: "current must be an item id", path: ["current"] }),
  slots: {
    actions: { description: "At the end of the bar: icon buttons, a menu, an avatar", accepts: ["dna.button", "dna.menu", "dna.avatar", "dna.command-palette"], max: 4 },
  },
  events: { navigate: { description: "The user picked an item; the app routes instead of following href", payload: "string (the item id)" } },
  // The name and one bar per link; links are not drawn while the page loads.
  ghost: (p) => ({
    kind: "row",
    gap: "md",
    align: "center",
    inset: { x: "md", y: "none" },
    minHeight: { control: "lg", plus: "sm" },
    children: [...(p.brand || p.title ? [{ kind: "text", style: p.brand ? "heading.sm" : "body.md", width: "short" } as const] : []), ...p.items.map(() => ({ kind: "text", style: "label.md", width: "word" }) as const)],
  }),
  a11y: {
    role: "navigation",
    accessibleName: "required",
    notes: ["A navigation landmark. The brand links home; the current item is marked aria-current=page. Inside an AppShell a narrow screen adds a Menu button that opens the sidebar."],
  },
  examples: [
    {
      name: "Product bar",
      props: {
        brand: { name: "kaayo", href: "#home" },
        current: "projects",
        items: [
          { id: "overview", label: "Overview", href: "#overview" },
          { id: "projects", label: "Projects", href: "#projects" },
          { id: "team", label: "Team", href: "#team" },
          { id: "billing", label: "Billing", href: "#billing" },
        ],
      },
      slots: {
        actions: [
          { type: "Button", props: { label: "Search", hideLabel: true, iconStart: "search", variant: "tertiary" } },
          { type: "Button", props: { label: "Notifications", hideLabel: true, iconStart: "bell", variant: "tertiary" } },
          { type: "Avatar", props: { name: "Miguel Ferreira", size: "sm" } },
        ],
      },
    },
    { name: "Brand only", description: "With a sidebar across the top, the bar keeps only the name and the actions.", props: { brand: { name: "kaayo", href: "#home" } } },
    {
      name: "Beside a sidebar",
      description: "Cloudflare's arrangement: the section's title and the app's actions.",
      props: { title: "R2 Object Storage" },
      slots: {
        actions: [
          { type: "Button", props: { label: "Ask AI", iconStart: "star", variant: "tertiary" } },
          { type: "Button", props: { label: "Support", iconStart: "help", variant: "tertiary" } },
          { type: "Avatar", props: { name: "Miguel Ferreira", size: "sm" } },
        ],
      },
    },
  ],
})
