import { z } from "zod"
import { IconName } from "../tokens.ts"

/** One destination in a navigation: shared by Sidebar and TopNav. */
export const NavItem = z
  .object({
    id: z.string().min(1).max(40),
    label: z.string().min(1).max(32),
    href: z.string().min(1),
    icon: IconName.optional().describe("Before the label"),
    count: z.number().int().min(0).max(99999).optional().describe("A Counter after the label, such as unread items"),
    isDisabled: z.boolean().default(false),
  })
  .strict()

/** Item ids must be unique, and `current` must name one of them. */
export const navItemRules = {
  unique: (ids: string[]) => new Set(ids).size === ids.length,
  current: (ids: string[], current: string | undefined) => current === undefined || ids.includes(current),
}
