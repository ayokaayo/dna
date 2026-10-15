import { z } from "zod"
import { defineContract } from "../define.ts"
import { IconSize, Tone } from "../tokens.ts"

export const MotifKind = z.enum(["sparkle", "orbit", "petals"])
export const MotifContract = defineContract({
  id: "dna.motif", name: "Motif", layer: "atom", status: "experimental", since: "0.5.0", platforms: ["web", "native"],
  intent: {
    purpose: "A decorative geometric accent drawn from code, with theme colours. Never conveys a status or an action.",
    useWhen: ["a small accent beside editorial copy", "a recurring brand motif"],
    avoidWhen: [{ case: "an action or meaningful symbol", use: "dna.icon" }, { case: "a status", use: "dna.status-dot" }],
  },
  props: z.object({ kind: MotifKind.default("sparkle"), tone: Tone.default("accent"), size: IconSize.default("lg") }),
  ghost: () => ({ kind: "frame" }),
  a11y: { accessibleName: "none", notes: ["Always hidden from assistive technology and never focusable."] },
  examples: [
    { name: "Sparkle", props: { kind: "sparkle" } },
    { name: "Orbit", props: { kind: "orbit" } },
    { name: "Petals", props: { kind: "petals" } },
  ],
})
