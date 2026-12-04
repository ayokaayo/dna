import { z } from "zod"
import { defineContract } from "../define.ts"
import { ControlSize, IconName } from "../tokens.ts"

const Tab = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1).max(24),
    icon: IconName.optional().describe("Before the label. progress and index tabs draw it duotone"),
    count: z.number().int().min(0).max(99999).optional().describe("A Counter after the label, such as unread items"),
    isComplete: z.boolean().default(false).describe("progress only: the step is done, and shows a check"),
    isDisabled: z.boolean().default(false),
  })
  .strict()

export const TabsContract = defineContract({
  id: "dna.tabs",
  name: "Tabs",
  layer: "compound",
  status: "experimental",
  since: "0.3.0",
  platforms: ["web", "native"],
  intent: {
    purpose:
      "Switches between views in place, one panel at a time. line: underlined tabs for sibling views. progress: large arrow-shaped steps for a sequence, numbered or with icons, done steps checked. index: a tray of tabs where only the selected one is boxed.",
    useWhen: [
      "line: two to six sibling views of one object, such as Overview, Activity and Settings",
      "progress: a flow done in order, such as Cart, Shipping, Payment, Review",
      "index: a compact view switch or filter, such as Day, Week, Month",
    ],
    avoidWhen: [
      { case: "going to another page", use: "dna.link" },
      { case: "choosing a form value", use: "dna.radio-group" },
      { case: "more than six views", use: "dna.select" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(40).describe("Names the tab list for screen readers; not shown"),
      variant: z.enum(["line", "progress", "index"]).default("line"),
      tabs: z.array(Tab).min(2).max(6),
      keepMounted: z.boolean().default(false).describe("Keep inactive panels mounted so drafts and scroll state survive tab changes; inactive panels remain hidden"),
      defaultValue: z.string().optional().describe("The tab selected at first; the first tab when absent"),
      size: ControlSize.extract(["sm", "md"]).default("md").describe("progress steps are one control size taller"),
    })
    .refine((p) => new Set(p.tabs.map((t) => t.id)).size === p.tabs.length, { message: "Tab ids must be unique", path: ["tabs"] })
    .refine((p) => p.defaultValue === undefined || p.tabs.some((t) => t.id === p.defaultValue && !t.isDisabled), {
      message: "defaultValue must be the id of an enabled tab",
      path: ["defaultValue"],
    })
    .refine((p) => p.variant === "progress" || p.tabs.every((t) => !t.isComplete), {
      message: "isComplete marks steps, so it needs variant progress",
      path: ["tabs"],
    }),
  slots: {
    default: {
      description: "One panel per tab, in tab order. Leave it empty for a bar that only reports changes",
      accepts: "any",
    },
  },
  events: { change: { description: "The user selected a tab", payload: "string (the tab id)" } },
  // The bar as one block at its height, then the selected tab's panel.
  ghost: (p) => ({
    kind: "column",
    gap: "md",
    children: [
      {
        kind: "box",
        width: "fill",
        height: { control: p.variant === "progress" ? (p.size === "sm" ? "md" : "lg") : p.size, ...(p.variant === "index" && { plus: "2xs" as const }) },
        radius: p.variant === "line" ? "none" : "md",
      },
      { kind: "slot", take: 1, from: Math.max(0, p.tabs.findIndex((t) => t.id === p.defaultValue)) },
    ],
  }),
  a11y: {
    role: "tablist",
    accessibleName: "required",
    keyboard: { "Arrow keys": "move between tabs and select", Home: "first tab", End: "last tab", Tab: "into the panel" },
    notes: ["Each tab names its panel. A count is read after the label; a done step is read as 'done'; progress steps are read with their number."],
  },
  examples: [
    {
      name: "Line",
      props: {
        label: "Project",
        tabs: [
          { id: "overview", label: "Overview" },
          { id: "activity", label: "Activity", count: 12 },
          { id: "settings", label: "Settings", icon: "settings" },
        ],
      },
      slots: {
        default: [
          { type: "Text", props: {}, slots: { default: "Everything about the project at a glance." } },
          { type: "Text", props: {}, slots: { default: "Twelve changes since yesterday." } },
          { type: "Text", props: {}, slots: { default: "Name, members and access." } },
        ],
      },
    },
    {
      name: "Progress, numbered",
      description: "Steps done in order. Done steps show a check; the rest show their number.",
      props: {
        label: "Checkout",
        variant: "progress",
        defaultValue: "payment",
        tabs: [
          { id: "cart", label: "Cart", isComplete: true },
          { id: "shipping", label: "Shipping", isComplete: true },
          { id: "payment", label: "Payment" },
          { id: "review", label: "Review" },
        ],
      },
    },
    {
      name: "Progress, icons",
      props: {
        label: "Setup",
        variant: "progress",
        size: "sm",
        tabs: [
          { id: "account", label: "Account", icon: "user" },
          { id: "team", label: "Team", icon: "users", count: 3 },
          { id: "files", label: "Files", icon: "folder" },
        ],
      },
    },
    {
      name: "Index",
      description: "A compact switch: the tray holds the tabs, and only the selected one is boxed.",
      props: {
        label: "Inbox",
        variant: "index",
        defaultValue: "open",
        tabs: [
          { id: "all", label: "All", icon: "mail" },
          { id: "open", label: "Open", icon: "bell", count: 4 },
          { id: "closed", label: "Closed", icon: "check-circle" },
          { id: "archived", label: "Archived", icon: "folder", isDisabled: true },
        ],
      },
    },
    {
      name: "Line filter bar",
      description: "Small tabs with no panels: the screen reads the change and filters its list.",
      props: {
        label: "Filter",
        size: "sm",
        tabs: [
          { id: "all", label: "All" },
          { id: "open", label: "Open", count: 4 },
          { id: "closed", label: "Closed" },
        ],
      },
    },
  ],
})
