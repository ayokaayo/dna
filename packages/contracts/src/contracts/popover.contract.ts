import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconName } from "../tokens.ts"

const Option = z
  .object({
    id: z.string().min(1).max(40),
    label: z.string().min(1).max(60),
    description: z.string().min(1).max(80).optional(),
    icon: IconName.optional(),
    isDisabled: z.boolean().default(false),
  })
  .strict()

const Action = z
  .object({
    id: z.string().min(1).max(40),
    label: z.string().min(1).max(40),
    icon: IconName.optional(),
    variant: z.enum(["default", "danger"]).default("default"),
    isDisabled: z.boolean().default(false),
  })
  .strict()

export const PopoverContract = defineContract({
  id: "dna.popover",
  name: "Popover",
  layer: "organism",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web", "native"],
  encloses: true,
  intent: {
    purpose:
      "A panel that opens from its trigger, with an arrow pointing back at it: content first, then an optional search that filters a list (the chosen one checked), then actions under a line. One component for an account switcher (press), a context menu (right-click or long press) and a rich tooltip (hover or focus). On mobile it opens as a sheet from the bottom.",
    useWhen: [
      "switching account, workspace or project, with search when the list is long",
      "a context menu on a row or a card",
      "a tooltip that needs more than a line: a title, a figure, a link",
    ],
    avoidWhen: [
      { case: "a short label for an icon button", use: "dna.tooltip" },
      { case: "a plain list of actions behind a button", use: "dna.menu" },
      { case: "a task that needs the user's full attention", use: "dna.dialog" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(40).describe("Names the panel for screen readers, such as Switch account"),
      openOn: z.enum(["press", "context", "hover"]).default("press").describe("press: click or tap. context: right-click, the context-menu key or Shift+F10, or a long press. hover: pointer rest or keyboard focus, or a long press"),
      placement: z.enum(["bottom", "top", "start", "end"]).default("bottom"),
      defaultOpen: z.boolean().default(false).describe("Starts open, such as in documentation"),
      arrow: z.boolean().default(true).describe("A small arrow on the panel's edge, pointing at the trigger"),
      search: z
        .object({ placeholder: z.string().min(1).max(40) })
        .strict()
        .optional()
        .describe("A search field at the top that filters the options"),
      options: z.array(Option).max(50).optional().describe("A list to choose from; picking one closes the panel"),
      selected: z.string().optional().describe("The option shown with a check, such as the current account"),
      actions: z.array(Action).max(4).optional().describe("Under a line at the bottom, such as Create account"),
      emptyLabel: z.string().min(1).max(40).default("No results").describe("Shown when the search matches nothing"),
    })
    .refine((p) => p.search === undefined || (p.options?.length ?? 0) > 0, { message: "search filters options; give options too", path: ["search"] })
    .refine((p) => p.selected === undefined || (p.options ?? []).some((o) => o.id === p.selected), { message: "selected must be an option id", path: ["selected"] })
    .refine((p) => new Set([...(p.options ?? []), ...(p.actions ?? [])].map((x) => x.id)).size === (p.options?.length ?? 0) + (p.actions?.length ?? 0), {
      message: "Option and action ids must be unique",
      path: ["options"],
    })
    .refine((p) => p.openOn !== "hover" || (!p.search && !p.options?.length && !p.actions?.length), {
      message: "A hover popover is a rich tooltip: content only. Lists and actions need press or context, so the panel stays while the user reaches it",
      path: ["openOn"],
    }),
  slots: {
    trigger: { description: "What opens it: a button, an avatar, or for context and hover anything on the page", accepts: "any", min: 1, max: 1 },
    default: { description: "Content at the top of the panel: a title, text, a metric, a link", accepts: "any" },
  },
  events: {
    select: { description: "The user picked an option", payload: "string (the option id)" },
    action: { description: "The user picked an action", payload: "string (the action id)" },
    openChange: { description: "The panel opened or closed", payload: "boolean" },
  },
  // The trigger draws as its own ghost; the closed panel draws nothing.
  ghost: () => ({ kind: "frame" }),
  a11y: {
    role: "dialog",
    accessibleName: "required",
    keyboard: {
      "Enter or Space": "open (press)",
      "Shift+F10 or the context-menu key": "open (context)",
      "Up and Down": "move through the options, also from the search field",
      Enter: "pick the highlighted option",
      Escape: "close and return focus to the trigger",
    },
    notes: [
      "The panel is a non-modal dialog named by label. Options are a menu of radio items, so the checked one is announced; actions are a second menu.",
      "Hover opens after the pointer rests, and focus opens at once; the panel stays while the pointer moves into it. Touch opens it with a long press.",
      "A context trigger listens for the context-menu key on whatever inside it has focus, so it must hold something focusable, such as a card with an href.",
    ],
  },
  examples: [
    {
      name: "Account switcher",
      props: {
        label: "Switch account",
        search: { placeholder: "Search accounts..." },
        options: [
          { id: "miguel", label: "Miguel's account" },
          { id: "northwind", label: "Northwind studio" },
          { id: "atlas", label: "Atlas" },
        ],
        selected: "miguel",
        actions: [{ id: "create", label: "Create account", icon: "plus" }],
      },
      slots: { trigger: [{ type: "Button", props: { label: "Miguel's account", iconEnd: "chevron-down", variant: "tertiary" } }] },
    },
    {
      name: "Context menu",
      description: "Right-click the card, or long press on mobile.",
      props: {
        label: "Project actions",
        openOn: "context",
        actions: [
          { id: "rename", label: "Rename", icon: "pencil" },
          { id: "share", label: "Share", icon: "share" },
          { id: "delete", label: "Delete", icon: "trash", variant: "danger" },
        ],
      },
      slots: { trigger: [{ type: "Card", props: { title: "Northwind redesign", description: "Right-click for actions", href: "#northwind" } }] },
    },
    {
      name: "Rich tooltip",
      description: "Rest the pointer on the button, or focus it.",
      props: { label: "Class A operations", openOn: "hover", placement: "top" },
      slots: {
        trigger: [{ type: "Button", props: { label: "Class A operations", iconEnd: "info", variant: "tertiary" } }],
        default: [
          { type: "Metric", props: { label: "This month", value: "4.89k" } },
          { type: "Text", props: { style: "body.sm", color: "muted" }, slots: { default: "Writes, lists and copies. The first million each month are free." } },
        ],
      },
    },
  ],
})
