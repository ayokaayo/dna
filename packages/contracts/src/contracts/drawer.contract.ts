import { z } from "zod"
import { defineContract } from "../define.ts"

export const DrawerContract = defineContract({
  id: "dna.drawer",
  name: "Drawer",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web"],
  intent: {
    purpose:
      "A titled side panel for detail and a task beside the page. Inline it sits next to the content as its own region, so the page stays visible and usable; as an overlay it slides in from the end over a dimmed page and holds focus like a dialog.",
    useWhen: ["working on one item while seeing the rest, such as resolving an incident next to the roster", "detail of a selected row or cell"],
    avoidWhen: [
      { case: "a short decision that must be answered first", use: "dna.dialog" },
      { case: "a few lines next to a control", use: "dna.popover" },
    ],
  },
  props: z.object({
    title: z.string().min(1).max(80).describe("Heading and accessible name of the panel"),
    description: z.string().max(160).optional(),
    mode: z.enum(["inline", "overlay"]).default("inline").describe("inline: a region beside the content. overlay: slides over the page and traps focus"),
    size: z.enum(["sm", "md", "lg"]).default("md").describe("Width: the dialog sizes"),
    isDismissable: z.boolean().default(true).describe("Shows a close button; an overlay also closes on Escape and outside press"),
    defaultOpen: z.boolean().default(false).describe("Overlay only: open on first render. An inline panel shows whenever it is rendered"),
  }),
  slots: {
    trigger: { description: "Overlay only: the Button that opens it", accepts: ["dna.button"], max: 1 },
    default: { description: "The panel's body; it scrolls when it is taller than the panel", accepts: "any" },
    actions: { description: "Buttons pinned to the bottom, primary last", accepts: ["dna.button"], max: 3 },
  },
  composition: [
    {
      kind: "maxMatching",
      description: "A drawer has at most one primary action",
      slot: "actions",
      match: { type: "dna.button", prop: "variant", equals: "primary" },
      max: 1,
    },
  ],
  events: { close: { description: "The close button, Escape or an outside press closed it" } },
  encloses: true,
  ghost: () => ({ kind: "none" }),
  a11y: {
    role: "complementary",
    accessibleName: "required",
    keyboard: { Escape: "close an overlay when dismissable", Tab: "an overlay keeps focus inside" },
    notes: [
      "Inline: an aside named by its title (complementary landmark); focus is not moved.",
      "Overlay: a modal dialog; focus moves in on open and back to the trigger on close.",
    ],
  },
  examples: [
    {
      name: "Inline incident",
      props: { title: "Sick leave: Jordi Puig", description: "3 to 5 December · 3 shifts to cover" },
      slots: {
        default: [{ type: "Text", props: { style: "body.sm" }, slots: { default: "Night on 3 December is uncovered." } }],
        actions: [
          { type: "Button", props: { label: "Discard" } },
          { type: "Button", props: { label: "Apply change", variant: "primary" } },
        ],
      },
    },
    {
      name: "Overlay",
      props: { title: "Filters", mode: "overlay", size: "sm", defaultOpen: true },
      slots: {
        trigger: [{ type: "Button", props: { label: "Filters", iconStart: "filter" } }],
        default: [{ type: "Switch", props: { label: "Only show gaps" } }],
      },
    },
  ],
})
