import { z } from "zod"
import { defineContract } from "../define.ts"
import { ControlSize, IconName } from "../tokens.ts"

const Tab = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1).max(24),
    icon: IconName.optional().describe("Decorative icon before the label"),
    count: z.number().int().min(0).max(999).optional().describe("A number after the label, such as unread items"),
    isDisabled: z.boolean().default(false),
  })
  .strict()

export const TabsContract = defineContract({
  id: "dna.tabs",
  name: "Tabs",
  layer: "component",
  status: "experimental",
  since: "0.3.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Switches between views of the same thing in place, one panel at a time. The selected tab is marked by a line under it.",
    useWhen: ["two to six sibling views of one object, such as Overview, Activity and Settings", "a filter bar whose views are peers"],
    avoidWhen: [
      { case: "going to another page", use: "dna.link" },
      { case: "choosing a form value", use: "dna.radio-group" },
      { case: "more than six views", use: "dna.select" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(40).describe("Names the tab list for screen readers; not shown"),
      tabs: z.array(Tab).min(2).max(6),
      defaultValue: z.string().optional().describe("The tab selected at first; the first tab when absent"),
      size: ControlSize.extract(["sm", "md"]).default("md"),
    })
    .refine((p) => new Set(p.tabs.map((t) => t.id)).size === p.tabs.length, { message: "Tab ids must be unique", path: ["tabs"] })
    .refine((p) => p.defaultValue === undefined || p.tabs.some((t) => t.id === p.defaultValue && !t.isDisabled), {
      message: "defaultValue must be the id of an enabled tab",
      path: ["defaultValue"],
    }),
  slots: {
    default: {
      description: "One panel per tab, in tab order. Leave it empty for a bar that only reports changes",
      accepts: "any",
    },
  },
  events: { change: { description: "The user selected a tab", payload: "string (the tab id)" } },
  ghost: (p) => {
    const selected = Math.max(0, p.tabs.findIndex((t) => t.id === p.defaultValue))
    return {
      kind: "column",
      gap: "md",
      children: [
        {
          kind: "row",
          gap: "md",
          align: "center",
          children: p.tabs.map((t) => ({
            kind: "box",
            width: { chars: t.label.length + (t.icon ? 2 : 0) + (t.count !== undefined ? String(t.count).length + 1 : 0), style: "label.md" },
            height: { control: p.size },
            radius: "sm",
          })),
        },
        { kind: "slot", take: 1, from: selected },
      ],
    }
  },
  a11y: {
    role: "tablist",
    accessibleName: "required",
    keyboard: { "Arrow keys": "move between tabs and select", Home: "first tab", End: "last tab", Tab: "into the panel" },
    notes: ["Each tab names its panel. A count is read after the label."],
  },
  examples: [
    {
      name: "With panels",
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
      name: "Filter bar",
      description: "Small tabs with no panels: the screen reads the change and filters its list.",
      props: {
        label: "Filter",
        size: "sm",
        defaultValue: "open",
        tabs: [
          { id: "all", label: "All" },
          { id: "open", label: "Open", count: 4 },
          { id: "closed", label: "Closed" },
          { id: "archived", label: "Archived", isDisabled: true },
        ],
      },
    },
  ],
})
