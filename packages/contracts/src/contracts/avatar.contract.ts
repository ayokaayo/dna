import { z } from "zod"
import { defineContract } from "../define.ts"
import { ControlSize } from "../tokens.ts"

export const AvatarContract = defineContract({
  id: "dna.avatar",
  name: "Avatar",
  layer: "primitive",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A person or team shown as a picture, or as their initials when there is no picture or it fails to load. Always round, the deliberate exception to square corners, and sized like controls so it lines up with buttons and fields.",
    useWhen: ["authors, assignees and members", "the signed-in account"],
    avoidWhen: [
      { case: "an object or file type rather than a person", use: "dna.icon" },
      { case: "a live presence or status", use: "dna.status-dot" },
    ],
  },
  props: z.object({
    name: z.string().min(1).max(80).describe("The person's name: the initials come from it, and it is the accessible name"),
    src: z.string().min(1).optional().describe("Picture URL. Without it, or if it fails to load, the initials show"),
    size: ControlSize.default("md").describe("Matches control heights, so an avatar lines up with buttons in a row"),
    decorative: z
      .boolean()
      .default(false)
      .describe("True when the name is already written next to it, so screen readers do not read the name twice"),
  }),
  ghost: (p) => ({ kind: "box", width: { control: p.size }, height: { control: p.size }, radius: "full" }),
  a11y: {
    role: "img",
    accessibleName: "required",
    notes: ["The name prop is the accessible name. Initials are never read on their own."],
  },
  examples: [
    { name: "Initials", props: { name: "Ana Costa" } },
    { name: "One name", props: { name: "Miguel", size: "sm" } },
    { name: "Large", props: { name: "Northwind Design Team", size: "lg" } },
  ],
})

/** Up to two initials: the first letters of the first and last words. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const first = words[0]?.[0] ?? ""
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : ""
  return (first + last).toUpperCase()
}
