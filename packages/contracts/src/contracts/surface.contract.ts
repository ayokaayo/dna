import { z } from "zod"
import { defineContract } from "../define.ts"
import { BgColor, Radius, Shadow, Space } from "../tokens.ts"

export const SurfaceContract = defineContract({
  id: "dna.surface",
  name: "Surface",
  layer: "primitive",
  status: "stable",
  since: "0.1.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A container with a token background, padding, radius, border and elevation.",
    useWhen: ["cards", "panels", "window bodies", "grouping related content visually"],
    avoidWhen: [{ case: "layout without visual treatment", use: "dna.stack" }],
  },
  props: z.object({
    background: BgColor.extract(["canvas", "surface", "raised", "sunken"]).default("surface"),
    padding: Space.default("md"),
    radius: Radius.default("md"),
    border: z.boolean().default(false),
    shadow: Shadow.optional(),
  }),
  slots: { default: { description: "Content", accepts: "any" } },
  encloses: true,
  ghost: () => ({ kind: "frame" }),
  a11y: { accessibleName: "none" },
  examples: [
    { name: "Card", props: { border: true } },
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
