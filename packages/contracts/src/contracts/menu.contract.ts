import { z } from "zod"
import { defineContract } from "../define.ts"
import { ControlSize, IconName } from "../tokens.ts"

const MenuItem = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1).max(40),
    icon: IconName.optional().describe("Decorative icon before the label"),
    shortcut: z.string().min(1).max(12).optional().describe("Keyboard shortcut shown after the label, such as ⌘C. Shown only; the app binds the keys"),
    variant: z.enum(["default", "danger"]).default("default").describe("danger: destructive, in the danger colour"),
    separatorBefore: z.boolean().default(false).describe("Draws a line above this item to start a new group"),
    isDisabled: z.boolean().default(false),
  })
  .strict()

export const MenuContract = defineContract({
  id: "dna.menu",
  name: "Menu",
  layer: "component",
  status: "experimental",
  since: "0.3.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A button that opens a list of actions. A panel under the button on web and a sheet from the bottom on mobile.",
    useWhen: ["three or more secondary actions on one object, such as a row's edit, duplicate and delete", "an overflow (more) button in a toolbar"],
    avoidWhen: [
      { case: "picking a value that stays shown", use: "dna.select" },
      { case: "one or two actions", use: "dna.button" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(40).describe("The trigger's label, and its accessible name when hideLabel is set"),
      hideLabel: z.boolean().default(false).describe("Icon-only trigger showing iconStart, such as a more button"),
      iconStart: IconName.optional().describe("Decorative icon before the trigger's label"),
      variant: z.enum(["primary", "secondary", "tertiary"]).default("secondary").describe("The trigger's button variant"),
      size: ControlSize.default("md"),
      items: z.array(MenuItem).min(1).max(30),
      isDisabled: z.boolean().default(false),
    })
    .refine((p) => !p.hideLabel || p.iconStart !== undefined, {
      message: "hideLabel requires iconStart, otherwise the trigger has no visible content",
      path: ["hideLabel"],
    })
    .refine((p) => new Set(p.items.map((i) => i.id)).size === p.items.length, { message: "Item ids must be unique", path: ["items"] })
    .refine((p) => !p.items[0]?.separatorBefore, { message: "The first item cannot start with a separator", path: ["items"] }),
  placement: [
    {
      kind: "enclosed",
      when: { hideLabel: true, variant: "tertiary" },
      description: "A boxless icon-only trigger must sit inside a component that draws a box, as with Button.",
    },
  ],
  events: { action: { description: "The user picked an item", payload: "string (the item id)" } },
  // The trigger is a Button with a chevron after a visible label; the closed list draws nothing.
  ghost: (p) => ({
    kind: "box",
    width: p.hideLabel
      ? { control: p.size }
      : { chars: p.label.length + 2 + (p.iconStart ? 2 : 0), style: "label.md", pad: p.size === "sm" ? "sm" : p.size === "md" ? "md" : "lg" },
    height: { control: p.size },
    radius: "md",
  }),
  a11y: {
    role: "button",
    accessibleName: "required",
    keyboard: { "Enter/Space/ArrowDown": "open", "Arrow keys": "move", Enter: "run the item", Escape: "close", "Type a letter": "jump to an item" },
    notes: ["The trigger has aria-haspopup and aria-expanded. Shortcuts are read after the item's label."],
  },
  examples: [
    {
      name: "Row actions",
      description: "The more button on a list row.",
      props: {
        label: "Actions",
        hideLabel: true,
        iconStart: "more-horizontal",
        items: [
          { id: "edit", label: "Edit", icon: "pencil", shortcut: "⌘E" },
          { id: "duplicate", label: "Duplicate", icon: "copy", shortcut: "⌘D" },
          { id: "share", label: "Share", icon: "share", isDisabled: true },
          { id: "delete", label: "Delete", icon: "trash", variant: "danger", separatorBefore: true },
        ],
      },
    },
    {
      name: "Labelled",
      props: {
        label: "Sort",
        iconStart: "sort",
        size: "sm",
        items: [
          { id: "newest", label: "Newest first" },
          { id: "oldest", label: "Oldest first" },
          { id: "name", label: "Name" },
        ],
      },
    },
  ],
})
