import { z } from "zod"
import { defineContract } from "../define.ts"

export const IMAGE_RATIOS = { square: 1, landscape: 4 / 3, portrait: 3 / 4, wide: 16 / 9 } as const
export const ImageContract = defineContract({
  id: "dna.image", name: "Image", layer: "atom", status: "experimental", since: "0.5.0", platforms: ["web", "native"],
  intent: {
    purpose: "Actual product media in a stable, responsive frame, with a named crop and accessible loading/error fallback.",
    useWhen: ["a supplied photo or uploaded file thumbnail", "an application-provided document preview"],
    avoidWhen: [{ case: "coded decorative artwork", use: "dna.illustration" }, { case: "a person", use: "dna.avatar" }],
  },
  props: z.object({
    src: z.string().trim().min(1).describe("Application-provided image URI. Supply trusted local or remote image content."),
    alt: z.string().trim().min(1).max(240).optional().describe("Required for meaningful media; describe the content, not its appearance alone"),
    decorative: z.boolean().default(false),
    aspectRatio: z.enum(["square", "landscape", "portrait", "wide"]).default("landscape"),
    fit: z.enum(["cover", "contain"]).default("cover"),
  }).refine(p => p.decorative || !!p.alt, { path: ["alt"], message: "Meaningful images need alt text; otherwise mark decorative true" }),
  ghost: () => ({ kind: "box", width: "fill", height: { control: "lg", times: 4 }, radius: "md" }),
  a11y: { accessibleName: "none", notes: ["Meaningful media exposes alt text while loading and after errors. Decorative media is always hidden."] },
  examples: [{ name: "Unavailable thumbnail", props: { src: "/dna-example-missing-thumbnail.png", alt: "First page of the project brief", aspectRatio: "portrait", fit: "contain" } }],
})
