import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconName } from "../tokens.ts"

export const EmptyStateContract = defineContract({
  id: "dna.empty-state",
  name: "EmptyState",
  layer: "compound",
  status: "experimental",
  since: "0.4.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "What a list, table or page shows when it has nothing yet: an icon or coded visual, a title, a line on why, and the action that fills it.",
    useWhen: ["a list with no items yet", "a search with no results", "a page the user has not set up"],
    avoidWhen: [
      { case: "content still loading", use: "the screen's loading ghosts" },
      { case: "an error", use: "dna.toast or a field message" },
    ],
  },
  props: z.object({
    title: z.string().min(1).max(60),
    description: z.string().min(1).max(200).optional(),
    icon: IconName.default("folder"),
    level: z.number().int().min(2).max(4).default(3).describe("The title's heading level in the page outline"),
  }),
  slots: {
    visual: { description: "One visual replacing the default icon", accepts: ["dna.illustration", "dna.motif", "dna.image"], max: 1 },
    actions: { description: "The action that fills the empty space, and an optional second one", accepts: ["dna.button"], max: 2 },
  },
  composition: [
    { kind: "maxMatching", description: "An empty state has at most one primary action", slot: "actions", match: { type: "dna.button", prop: "variant", equals: "primary" }, max: 1 },
  ],
  // While loading, nobody knows the list will be empty, so nothing draws.
  ghost: () => ({ kind: "none" }),
  a11y: { accessibleName: "none", notes: ["The title is a heading; the icon is decorative."] },
  examples: [
    { name: "Illustrated start", props: { title: "Make room for your next idea", description: "Create a project to bring your work together." }, slots: { visual: [{ type: "Illustration", props: { recipe: "workspace" } }], actions: [{ type: "Button", props: { label: "Create project", variant: "primary" } }] } },
    {
      name: "No files",
      props: { title: "No files yet", description: "Upload a file or drop it here to share it with your team.", icon: "upload" },
      slots: { actions: [{ type: "Button", props: { label: "Upload file", variant: "primary", iconStart: "upload" } }] },
    },
    {
      name: "No results",
      props: { title: "Nothing matches “invoice 2019”", description: "Check the spelling or search all folders.", icon: "search" },
      slots: { actions: [{ type: "Button", props: { label: "Search all folders" } }] },
    },
  ],
})
