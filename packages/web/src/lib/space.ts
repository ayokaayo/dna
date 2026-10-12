import type { SpaceToken } from "@dna/tokens"

// Written out in full so Tailwind can see every class name.
export const gap: Record<SpaceToken, string> = {
  none: "gap-none", "3xs": "gap-3xs", "2xs": "gap-2xs", xs: "gap-xs", sm: "gap-sm", md: "gap-md",
  lg: "gap-lg", xl: "gap-xl", "2xl": "gap-2xl", "3xl": "gap-3xl",
}

export const padding: Record<SpaceToken, string> = {
  none: "p-none", "3xs": "p-3xs", "2xs": "p-2xs", xs: "p-xs", sm: "p-sm", md: "p-md",
  lg: "p-lg", xl: "p-xl", "2xl": "p-2xl", "3xl": "p-3xl",
}
