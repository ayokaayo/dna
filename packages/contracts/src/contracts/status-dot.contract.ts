import { z } from "zod"
import { defineContract } from "../define.ts"
import { Tone } from "../tokens.ts"

export const StatusDotContract = defineContract({
  id: "dna.status-dot",
  name: "StatusDot",
  layer: "atom",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A small round dot that shows a state next to a label, such as a check that is running or failed. Always two colours: the tone's mark inside a darker 1px ring.",
    useWhen: ["live or build state beside a name", "presence"],
    avoidWhen: [{ case: "a state that needs words on screen", use: "dna.badge" }],
  },
  props: z.object({
    tone: Tone.default("neutral"),
    label: z.string().min(1).max(40).describe("What the state is, for screen readers, e.g. 'CI passing'"),
  }),
  // A status is data: showing a colour before it arrives would mislead, so nothing draws.
  ghost: () => ({ kind: "none" }),
  a11y: { role: "img", accessibleName: "required", notes: ["Round on purpose: at 8px a square reads as a rendering glitch."] },
  examples: [
    { name: "Passing", props: { tone: "success", label: "CI passing" } },
    { name: "Running", props: { tone: "warning", label: "CI running" } },
    { name: "Failed", props: { tone: "danger", label: "CI failed" } },
    { name: "Idle", props: { label: "CI not started" } },
  ],
})
