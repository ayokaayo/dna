import { z } from "zod"
import { defineContract } from "../define.ts"
import { ControlSize, Tone } from "../tokens.ts"
import { MotifKind } from "./motif.contract.ts"

export const AvatarContract = defineContract({
  id: "dna.avatar",
  name: "Avatar",
  layer: "atom",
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
    ring: z.boolean().default(false).describe("A decorative inset ring; does not convey selection or presence"),
    tone: Tone.default("neutral"),
    initialsStyle: z.enum(["label", "heading"]).default("label"),
    decoration: z.union([z.literal("none"), MotifKind]).default("none").describe("Pure decoration, never a status"),
    status: z.object({ label: z.string().trim().min(1).max(40), tone: Tone.default("success") }).strict().optional().describe("A meaningful indicator whose label joins the accessible name"),
    decorative: z
      .boolean()
      .default(false)
      .describe("True when the name is already written next to it, so screen readers do not read the name twice"),
  }).refine(p => !p.status || (!p.decorative && p.decoration === "none"), { path: ["status"], message: "Status needs an accessible avatar and cannot coexist with decoration" }),
  ghost: (p) => ({ kind: "box", width: { control: p.size }, height: { control: p.size }, radius: "full" }),
  a11y: {
    role: "img",
    accessibleName: "required",
    notes: ["The name prop is the accessible name. Initials are never read on their own."],
  },
  examples: [
    { name: "Initials", props: { name: "Vinna Garciano" } },
    { name: "One name", props: { name: "Miguel", size: "sm" } },
    { name: "Large", props: { name: "Meridian Design Team", size: "lg" } },
    { name: "Decorated", props: { name: "Miguel Ferreira", size: "lg", ring: true, initialsStyle: "heading", tone: "accent", decoration: "sparkle" } },
  ],
})

/** Up to two initials: the first letters of the first and last words. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const first = words[0]?.[0] ?? ""
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : ""
  return (first + last).toUpperCase()
}
