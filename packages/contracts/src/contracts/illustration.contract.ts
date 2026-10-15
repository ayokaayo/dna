import { z } from "zod"
import { defineContract } from "../define.ts"
import { Tone } from "../tokens.ts"
import { MotifKind } from "./motif.contract.ts"

export const IllustrationRecipe = z.enum(["workspace", "documents", "growth"])
export const IllustrationContract = defineContract({
  id: "dna.illustration", name: "Illustration", layer: "atom", status: "experimental", since: "0.5.0", platforms: ["web", "native"],
  intent: {
    purpose: "A decorative, coded scene: layered workspace cards, documents or growing bars. Theme tokens control its palette, edges and corners; geometry is deterministic.",
    useWhen: ["a welcoming onboarding panel", "a visual above an empty-state title", "a quiet illustration beside explanatory copy"],
    avoidWhen: [{ case: "actual file contents or a photograph", use: "dna.image" }, { case: "real statistics", use: "dna.metric" }],
  },
  props: z.object({
    recipe: IllustrationRecipe,
    tone: Tone.default("accent"),
    motif: MotifKind.default("sparkle"),
    size: z.enum(["sm", "md", "lg"]).default("md").describe("Maximum width derived from control sizes; always shrinks to its container"),
  }),
  ghost: () => ({ kind: "frame" }),
  a11y: { accessibleName: "none", notes: ["Always decorative. Put meaning in adjacent real text. The abstract bars are not data."] },
  examples: [
    { name: "Welcome", props: { recipe: "workspace" } },
    { name: "Documents", props: { recipe: "documents", motif: "orbit" } },
    { name: "Growth", props: { recipe: "growth", motif: "petals", tone: "success" } },
  ],
})
