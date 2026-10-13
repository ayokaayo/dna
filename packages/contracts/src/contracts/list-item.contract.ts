import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconName } from "../tokens.ts"

export const ListItemContract = defineContract({
  id: "dna.list-item",
  name: "ListItem",
  layer: "molecule",
  status: "experimental",
  since: "0.4.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "One row: an icon or avatar, a title with an optional line under it, and a short note at the end. With href the row is a link and shows a chevron.",
    useWhen: ["files, people, messages or settings in a List", "a row that leads to a detail page"],
    avoidWhen: [
      { case: "a few objects with more to say each", use: "dna.card" },
      { case: "a choice the user toggles", use: "dna.checkbox" },
    ],
  },
  props: z
    .object({
      title: z.string().min(1).max(80),
      description: z.string().min(1).max(160).optional(),
      meta: z.string().min(1).max(24).optional().describe("A short note at the end of the row, such as a time or size"),
      icon: IconName.optional().describe("Before the title, duotone"),
      avatar: z.object({ name: z.string().min(1).max(80), src: z.string().min(1).optional() }).strict().optional().describe("A person before the title, instead of an icon"),
      href: z.string().min(1).optional().describe("Makes the row a link and adds a chevron"),
      isDisabled: z.boolean().default(false),
    })
    .refine((p) => !(p.icon && p.avatar), { message: "Give a row an icon or an avatar, not both", path: ["icon"] }),
  ghost: (p) => ({
    kind: "row",
    gap: "sm",
    align: "center",
    inset: { x: "md", y: "xs" },
    minHeight: { control: "lg" },
    children: [
      ...(p.avatar ? [{ kind: "box", width: { control: "md" }, height: { control: "md" }, radius: "full" } as const] : []),
      ...(p.icon ? [{ kind: "box", width: { icon: "lg" }, height: { icon: "lg" }, radius: "sm" } as const] : []),
      {
        kind: "column",
        gap: "3xs",
        children: [
          { kind: "text", style: "label.md", width: "medium" },
          ...(p.description ? [{ kind: "text", style: "body.sm", width: "long" } as const] : []),
        ],
      },
    ],
  }),
  a11y: {
    accessibleName: "none",
    notes: ["A linked row is one link named by its title; the description and note are read after it."],
  },
  examples: [
    { name: "File", props: { icon: "file", title: "Q3 report.pdf", description: "Shared by Vinna Garciano", meta: "2.4 MB" } },
    { name: "Person", props: { avatar: { name: "Catalin Sendresc" }, title: "Catalin Sendresc", description: "catalin@northwind.com", href: "#people-catalin" } },
    { name: "Setting", props: { icon: "bell", title: "Notifications", meta: "On", href: "#notifications" } },
  ],
})
