import { z } from "zod"
import { IconName } from "../tokens.ts"

const base = {
  id: z.string().min(1).max(40),
  label: z.string().min(1).max(32),
  badge: z.string().min(1).max(12).optional().describe("A short tag after the label, such as New or Beta, drawn as a dashed pill"),
  isDisabled: z.boolean().default(false),
}

/** One destination in a navigation: shared by Sidebar and TopNav. */
export const NavItem = z
  .object({
    ...base,
    href: z.string().min(1),
    icon: IconName.optional().describe("Before the label; in a collapsed sidebar the icon is all that shows"),
    count: z.number().int().min(0).max(99999).optional().describe("A Counter after the label, such as unread items"),
  })
  .strict()

/** A page under a sidebar section, shown indented along a guide line. */
export const NavSubItem = z.object({ ...base, href: z.string().min(1) }).strict()

/**
 * A sidebar row: a link, or a section that opens to show its pages. A section has no href of its own and
 * opens by itself when it holds the current page.
 */
export const SidebarItem = z
  .object({
    ...base,
    href: z.string().min(1).optional(),
    icon: IconName.optional().describe("Before the label; in a collapsed sidebar the icon is all that shows"),
    count: z.number().int().min(0).max(99999).optional(),
    items: z.array(NavSubItem).min(1).max(12).optional().describe("Pages under this section; the row then opens and closes them"),
    defaultOpen: z.boolean().default(false).describe("A section starts open"),
  })
  .strict()
  .refine((i) => (i.href === undefined) !== (i.items === undefined), { message: "A sidebar item has an href or items, not both" })

/** Item ids must be unique, and `current` must name one of them. */
export const navItemRules = {
  unique: (ids: string[]) => new Set(ids).size === ids.length,
  current: (ids: string[], current: string | undefined) => current === undefined || ids.includes(current),
}
