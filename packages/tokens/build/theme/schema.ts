/**
 * Theme parameters. A theme is a handful of numbers; the generator derives
 * every themed token from them. Components never see these, only roles.
 */
import { z } from "zod"

const hue = z.number().min(0).max(360)
const chroma = z.number().min(0).max(0.37)

export const ThemeParams = z
  .object({
    name: z.string().regex(/^[a-z][a-z0-9-]*$/),
    description: z.string().optional(),
    color: z
      .object({
        neutralHue: hue.describe("Hue the greys lean towards"),
        neutralChroma: z.number().min(0).max(0.05).describe("How tinted the greys are; 0 is pure grey"),
        accentHue: hue,
        accentChroma: chroma.describe("Accent saturation; 0 makes the accent a neutral"),
        dangerHue: hue.default(25),
        successHue: hue.default(150),
        warningHue: hue.default(75),
        statusChroma: chroma.default(0.16),
        minContrast: z.number().min(3).max(7).default(4.5).describe("WCAG ratio every text role must meet"),
      })
      .strict(),
    type: z
      .object({
        text: z.array(z.string()).min(1).describe("Font stack for body text and labels"),
        heading: z.array(z.string()).min(1).describe("Font stack for headings and display text"),
        code: z.array(z.string()).min(1).describe("Font stack for code; should be monospaced"),
        baseSize: z.number().min(12).max(20).describe("Body text size in px"),
        ratio: z.number().min(1.05).max(1.6).describe("Each step of the type scale is this much larger"),
        weights: z
          .object({ regular: z.number(), medium: z.number(), semibold: z.number(), bold: z.number() })
          .strict()
          .default({ regular: 400, medium: 500, semibold: 600, bold: 700 }),
      })
      .strict(),
    space: z
      .object({
        base: z.number().min(2).max(8).describe("Spacing unit in px"),
        density: z.number().min(0.75).max(1.5).default(1).describe("Multiplies spacing and control heights"),
      })
      .strict(),
    shape: z
      .object({
        radius: z.number().min(0).max(24).describe("Medium radius in px; other steps scale from it"),
        depth: z.number().min(0).max(1).describe("Shadow strength; 0 is flat"),
      })
      .strict(),
    motion: z
      .object({
        speed: z.number().min(0).max(3).describe("1 is normal, higher is faster, 0 turns motion off"),
      })
      .strict(),
    /**
     * Escape hatch: replace any generated token by path. Mode tokens take an @light or @dark suffix,
     * e.g. {"radius.md": {"value": 2, "unit": "px"}, "color.bg.accent@dark": "{color.accent.400}"}.
     */
    overrides: z.record(z.string(), z.unknown()).default({}),
  })
  .strict()

export type ThemeParams = z.output<typeof ThemeParams>
export type ThemeParamsInput = z.input<typeof ThemeParams>
