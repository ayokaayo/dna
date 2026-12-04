import { z } from "zod"
import { defineContract } from "../define.ts"

export const PopoverContract = defineContract({
  id: "dna.popover",
  name: "Popover",
  layer: "compound",
  status: "experimental",
  since: "0.6.0",
  platforms: ["web"],
  intent: {
    purpose: "A small titled panel that opens next to a button and closes on Escape or an outside press. On web it can also open next to any element, such as a roster cell.",
    useWhen: ["a cell's or chip's detail with a link or an action", "a quick choice that does not need the whole page"],
    avoidWhen: [
      { case: "a hint of one line", use: "dna.tooltip" },
      { case: "a list of actions", use: "dna.menu" },
      { case: "a task with a form", use: "dna.drawer" },
    ],
  },
  props: z.object({
    title: z.string().min(1).max(60).describe("Heading and accessible name of the panel"),
    hideTitle: z.boolean().default(false).describe("Keeps the title for screen readers only"),
    placement: z.enum(["top", "bottom", "start", "end"]).default("bottom"),
    defaultOpen: z.boolean().default(false),
  }),
  slots: {
    trigger: { description: "The Button that opens it", accepts: ["dna.button"], max: 1 },
    default: { description: "The panel's content", accepts: "any" },
  },
  events: { openChange: { description: "It opened or closed", payload: "boolean" } },
  encloses: true,
  // The trigger draws as itself; the closed panel draws nothing.
  ghost: () => ({ kind: "none" }),
  a11y: {
    role: "dialog",
    accessibleName: "required",
    keyboard: { Escape: "close", Tab: "moves through the panel's controls" },
    notes: ["Focus moves into the panel when it opens and back to the trigger when it closes. The trigger has aria-expanded."],
  },
  examples: [
    {
      name: "Cell detail",
      props: { title: "Night, 3 December", defaultOpen: true },
      slots: {
        trigger: [{ type: "Button", props: { label: "Details", size: "sm" } }],
        default: [{ type: "Text", props: { style: "body.sm" }, slots: { default: "Uncovered since Jordi Puig went on sick leave." } }],
      },
    },
    {
      name: "Closed",
      props: { title: "Shift codes", placement: "end" },
      slots: { trigger: [{ type: "Button", props: { label: "Codes", iconStart: "info" } }] },
    },
  ],
})
