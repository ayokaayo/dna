import { z } from "zod"
import { defineContract } from "../define.ts"
import { Tone } from "../tokens.ts"

export const DocumentCoverContract = defineContract({
  id: "dna.document-cover", name: "DocumentCover", layer: "molecule", status: "experimental", since: "0.5.0", platforms: ["web", "native"],
  intent: {
    purpose: "An illustrative document cover composed from real text, with optional UI wireframe or chart sketch. Explicitly labelled as a cover illustration; never pretends to render a file.",
    useWhen: ["a branded document placeholder", "a template cover in a file card"],
    avoidWhen: [{ case: "a real document thumbnail is available", use: "dna.image" }],
  },
  props: z.object({
    brand: z.string().trim().min(1).max(40),
    title: z.string().trim().min(1).max(120),
    subtitle: z.string().trim().min(1).max(160).optional(),
    footer: z.string().trim().min(1).max(80).optional(),
    variant: z.enum(["typography", "wireframe", "chart"]).default("typography").describe("Typography only by default; optional UI wireframe or illustrative chart, never a logo or loose ornament"),
    tone: Tone.default("accent"),
  }),
  ghost: () => ({ kind: "box", width: "fill", height: { control: "lg", times: 6 }, radius: "md" }),
  a11y: { accessibleName: "none", notes: ["Text is readable in document order. The geometric artwork is decorative. Visible provenance says Cover illustration."] },
  examples: [
    { name: "Brand guide", props: { brand: "Meridian", title: "Room for possibility.", subtitle: "Brand guidelines", footer: "Edition 01" } },
    { name: "Report", props: { brand: "Studio", title: "Quarterly overview", variant: "chart" } },
    { name: "Project brief", props: { brand: "Studio", title: "A new perspective", variant: "wireframe", footer: "Research notes" } },
  ],
})
