import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconName } from "../tokens.ts"

const Command = z
  .object({
    id: z.string().min(1).max(40),
    label: z.string().min(1).max(60),
    description: z.string().min(1).max(80).optional(),
    icon: IconName.optional(),
    href: z.string().min(1).optional().describe("A page to go to; without one, picking it fires run"),
    keywords: z.array(z.string().min(1).max(30)).max(8).optional().describe("Other words that should find it, such as billing for Invoices"),
    shortcut: z.array(z.string().min(1).max(12)).min(1).max(4).optional().describe("Its own shortcut, drawn as keycaps, such as [\"G\", \"I\"]"),
    isDisabled: z.boolean().default(false),
  })
  .strict()

const Group = z
  .object({
    label: z.string().min(1).max(30).describe("A small heading over the group, such as Pages or Actions"),
    items: z.array(Command).min(1).max(20),
  })
  .strict()

export const CommandPaletteContract = defineContract({
  id: "dna.command-palette",
  name: "CommandPalette",
  layer: "organism",
  status: "experimental",
  since: "0.7.0",
  platforms: ["web", "native"],
  intent: {
    purpose:
      "Search the app and run a command from one place: ⌘K (Ctrl+K off Apple) opens a field over the page with results in groups, such as pages and actions. Type to filter, arrows to move, Enter to go. Its trigger is usually the app's SearchBar, which then opens the palette instead of searching in place. On mobile it opens full screen.",
    useWhen: ["jumping to any page or running a common action by name", "behind the quick search in a sidebar or top bar"],
    avoidWhen: [
      { case: "searching the records of one list or table", use: "dna.search-bar" },
      { case: "a short list of actions on one thing", use: "dna.menu" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(40).default("Command palette").describe("Names the palette for screen readers"),
      placeholder: z.string().min(1).max(60).default("Search or jump to..."),
      groups: z.array(Group).min(1).max(8),
      emptyLabel: z.string().min(1).max(60).default("No results"),
      shortcut: z.boolean().default(true).describe("⌘K (Ctrl+K) opens it from anywhere. Give it to one palette per page"),
      defaultOpen: z.boolean().default(false).describe("Starts open, such as in documentation"),
    })
    .refine((p) => {
      const ids = p.groups.flatMap((g) => g.items.map((i) => i.id))
      return new Set(ids).size === ids.length
    }, { message: "Command ids must be unique across groups", path: ["groups"] }),
  slots: {
    trigger: { description: "What opens it besides ⌘K: the app's SearchBar, or a button", accepts: ["dna.search-bar", "dna.button"], max: 1 },
  },
  events: {
    run: { description: "The user picked a command without an href", payload: "string (the command id)" },
    navigate: { description: "The user picked a command with an href; called instead of following it when handled", payload: "string (the command id)" },
    openChange: { description: "It opened or closed", payload: "boolean" },
  },
  ghost: () => ({ kind: "frame" }),
  a11y: {
    role: "dialog",
    accessibleName: "required",
    keyboard: {
      "⌘K / Ctrl+K": "open from anywhere, or close",
      "Up / Down": "move through the results",
      Enter: "go to the page or run the command",
      Escape: "clear the field, then close",
    },
    notes: [
      "Focus moves to the field when it opens and back to what opened it when it closes.",
      "The results are a menu: the field keeps focus while the arrows move a virtual cursor, so screen readers announce each result.",
    ],
  },
  examples: [
    {
      name: "Behind the quick search",
      description: "Press ⌘K, or the search.",
      props: {
        groups: [
          {
            label: "Pages",
            items: [
              { id: "dashboard", label: "Dashboard", icon: "home", href: "#dashboard" },
              { id: "projects", label: "Projects", icon: "folder", href: "#projects" },
              { id: "invoices", label: "Invoices", icon: "file", href: "#invoices", keywords: ["billing", "payments"] },
              { id: "settings", label: "Settings", icon: "settings", href: "#settings", keywords: ["preferences", "account"] },
            ],
          },
          {
            label: "Actions",
            items: [
              { id: "new-project", label: "New project", icon: "plus", shortcut: ["N"] },
              { id: "invite", label: "Invite people", icon: "users", description: "Add someone to Northwind studio" },
              { id: "theme", label: "Switch theme", icon: "moon", shortcut: ["shift", "T"] },
            ],
          },
        ],
      },
      slots: { trigger: [{ type: "SearchBar", props: { label: "Quick search", placeholder: "Quick search..." } }] },
    },
  ],
})
