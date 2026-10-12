import { createTV } from "tailwind-variants"

/**
 * DNA class names never conflict by construction (one utility per property per
 * token), and tailwind-merge cannot tell token utilities like text-label-md
 * (a size) from text-fg-default (a colour), so merging is off.
 */
export const tv = createTV({ twMerge: false })
