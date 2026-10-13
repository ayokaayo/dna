import { z } from "zod"
import { defineContract, type PropsOf } from "../define.ts"
import type { Ghost } from "../ghost.ts"
import { ControlSize, TextStyle } from "../tokens.ts"

export const SkeletonContract = defineContract({
  id: "dna.skeleton",
  name: "Skeleton",
  layer: "primitive",
  status: "experimental",
  since: "0.3.0",
  platforms: ["web", "native"],
  intent: {
    purpose:
      "A placeholder shape for content that is loading: text lines, a box or a circle, sized with tokens and pulsing gently. Every component already has its own ghost (its contract's ghost), so most screens get loading states from renderSpec with loading on; use Skeleton directly only for custom layouts.",
    useWhen: ["a custom layout whose content is loading", "content whose shape is known but whose data is not"],
    avoidWhen: [
      { case: "a screen built from a spec", use: "renderSpec with { loading: true }, which draws every component's ghost" },
      { case: "loading with no known shape, or a short wait", use: "dna.spinner" },
    ],
  },
  props: z.object({
    shape: z.enum(["text", "box", "circle"]).default("text").describe("text wraps like real text; box and circle take a control size"),
    style: TextStyle.default("body.md").describe("text: the text style whose size and line height the lines take"),
    width: z.enum(["word", "short", "medium", "long", "full"]).default("long").describe("text: the last line's width, from the generic ghost widths"),
    lines: z.number().int().min(1).max(6).default(1).describe("text: how many lines; all but the last are full width"),
    size: ControlSize.default("md").describe("box and circle: the height, from the control sizes"),
    fill: z.boolean().default(false).describe("box: take the full width instead of a square"),
  }),
  ghost: () => ({ kind: "frame" }),
  a11y: {
    accessibleName: "none",
    notes: ["Hidden from assistive technology. The loading region announces 'Loading' once instead, so a screen of ghosts is not read shape by shape."],
  },
  examples: [
    { name: "Paragraph", props: { lines: 3, width: "medium" } },
    { name: "Heading", props: { style: "heading.md", width: "medium" } },
    { name: "Box", props: { shape: "box", fill: true } },
    { name: "Circle", props: { shape: "circle", size: "lg" } },
  ],
})

/** The ghost a Skeleton draws, so every renderer reads the props the same way. */
export function skeletonGhost(p: PropsOf<typeof SkeletonContract>): Ghost {
  if (p.shape === "text") return { kind: "text", style: p.style, width: p.width, lines: p.lines }
  const side = { control: p.size }
  if (p.shape === "circle") return { kind: "box", width: side, height: side, radius: "full" }
  return { kind: "box", width: p.fill ? "fill" : side, height: side, radius: "md" }
}
