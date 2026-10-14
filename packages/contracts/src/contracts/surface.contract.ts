import { z } from "zod"
import { defineContract } from "../define.ts"
import { BgColor, Radius, Shadow, Space } from "../tokens.ts"

export const SurfaceContract = defineContract({
  id: "dna.surface",
  name: "Surface",
  layer: "atom",
  status: "stable",
  since: "0.1.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A container with a token background, padding, radius, border, elevation and an optional backdrop pattern.",
    useWhen: ["cards", "panels", "window bodies", "grouping related content visually"],
    avoidWhen: [{ case: "layout without visual treatment", use: "dna.stack" }],
  },
  props: z.object({
    background: BgColor.extract(["canvas", "surface", "raised", "sunken"]).default("surface"),
    padding: Space.default("md"),
    radius: Radius.default("md"),
    border: z.boolean().default(false),
    shadow: Shadow.optional(),
    pattern: z
      .enum(["none", "dots", "grid", "diagonal"])
      .default("none")
      .describe("A faint backdrop drawn in border.pattern behind the content: dots every space.md, a grid every space.lg, or 45° lines every space.sm. For canvases, boards and empty stages, not for text-heavy panels"),
  }),
  slots: { default: { description: "Content", accepts: "any" } },
  encloses: true,
  ghost: () => ({ kind: "frame" }),
  a11y: { accessibleName: "none" },
  examples: [
    { name: "Card", props: { border: true } },
    { name: "Dots", props: { border: true, pattern: "dots", padding: "xl" } },
    { name: "Grid", props: { border: true, pattern: "grid", padding: "xl" } },
    { name: "Diagonal", props: { border: true, pattern: "diagonal", padding: "xl" } },
    { name: "Raised panel", props: { background: "raised", shadow: "raised", radius: "lg", padding: "lg" } },
    {
      name: "PR bar",
      description:
        "A bar built from primitives: the Surface draws the box, so the close button inside it can be a boxless tertiary icon button.",
      props: { padding: "xs", border: true },
      slots: {
        default: [
          {
            type: "Stack",
            props: { direction: "row", align: "center", gap: "sm" },
            slots: {
              default: [
                { type: "Text", props: { style: "code.md", color: "muted" }, slots: { default: "#1" } },
                {
                  type: "Text",
                  props: { style: "code.md", color: "muted", truncate: "middle" },
                  slots: { default: "prototype/milestone-1" },
                },
                { type: "Badge", props: { parts: [{ text: "+18,991", tone: "success" }, { text: "−0", tone: "danger" }] } },
                {
                  type: "Stack",
                  props: { direction: "row", align: "center", gap: "2xs" },
                  slots: {
                    default: [
                      { type: "StatusDot", props: { tone: "warning", label: "CI running" } },
                      { type: "Text", props: { style: "label.md" }, slots: { default: "CI" } },
                    ],
                  },
                },
                { type: "Button", props: { label: "Close", iconStart: "x", hideLabel: true, variant: "tertiary", size: "sm" } },
              ],
            },
          },
        ],
      },
    },
  ],
})
