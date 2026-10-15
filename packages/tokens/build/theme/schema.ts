/**
 * Theme parameters. A theme is a handful of numbers; the generator derives
 * every themed token from them. Components never see these, only roles.
 */
import { z } from "zod"

const hue = z.number().min(0).max(360)

/** The calibrated palette. Order is the colour wheel, brown last. */
export const PALETTE = ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "brown"] as const
export const PaletteHue = z.enum(PALETTE)
export type PaletteHue = (typeof PALETTE)[number]

/** Phosphor's icon styles. Every icon in a theme uses one; components may still ask for a heavier one, such as a check mark. */
export const ICON_WEIGHTS = ["thin", "light", "regular", "bold", "fill", "duotone"] as const
export type IconWeight = (typeof ICON_WEIGHTS)[number]

export const ThemeParams = z
  .object({
    name: z.string().regex(/^[a-z][a-z0-9-]*$/),
    description: z.string().optional(),
    color: z
      .object({
        neutralHue: hue.describe("Hue the greys lean towards"),
        neutralChroma: z.number().min(0).max(0.05).describe("How tinted the greys are; 0 is pure grey"),
        master: z
          .string()
          .regex(/^#[0-9a-fA-F]{6}$/)
          .nullable()
          .default(null)
          .describe("Master colour as #rrggbb. Becomes the brand scale and pulls the palette towards it; null keeps the accent grey"),
        harmony: z.number().min(0).max(1).default(0.6).describe("How strongly the palette adapts to the master colour; 0 is off"),
        vividness: z.number().min(0).max(1.5).default(1).describe("Multiplies the saturation of every palette colour"),
        status: z
          .object({ danger: PaletteHue, warning: PaletteHue, success: PaletteHue, info: PaletteHue })
          .strict()
          .default({ danger: "red", warning: "orange", success: "green", info: "blue" })
          .describe("Which palette colour carries each status"),
        minContrast: z.number().min(4.5).max(7).default(4.5).describe("WCAG ratio every text role must meet: 4.5 (AA) to 7 (AAA)"),
        accent: z
          .enum(["brand", "neutral"])
          .default("brand")
          .describe("What primary buttons, links and focus use: the master colour, or grey that reaches near-black on focus. Without a master colour both are grey"),
        text: z.enum(["crisp", "soft"]).default("crisp").describe("Body text colour: near-black (crisp) or one step softer"),
        strokes: z
          .enum(["soft", "minimum", "strong", "graphic"])
          .default("minimum")
          .describe(
            "Strokes: soft hairlines, minimum 3:1 control edges, strong control edges, or graphic high-contrast edges on both controls and structural boxes",
          ),
      })
      .strict(),
    type: z
      .object({
        text: z.array(z.string()).min(1).describe("Font stack for body text and labels"),
        heading: z.array(z.string()).min(1).describe("Font stack for headings and display text"),
        code: z.array(z.string()).min(1).describe("Font stack for code; should be monospaced"),
        baseSize: z.number().min(12).max(20).describe("Body text size in px"),
        ratio: z.number().min(1.05).max(1.6).describe("Each step of the type scale is this much larger"),
        tracking: z.number().min(-0.05).max(0.05).default(0).describe("Letter spacing of headings and display text, in ems; negative tightens"),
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
        shadowStyle: z.enum(["soft", "hard"]).default("soft").describe("Soft ambient shadows or opaque, unblurred diagonal offsets; depth controls their distance and 0 removes them"),
        stroke: z.number().int().min(1).max(3).default(1).describe("Stroke width in px for control edges and borders; focus adds 1"),
      })
      .strict(),
    motion: z
      .object({
        speed: z.number().min(0).max(3).describe("1 is normal, higher is faster, 0 turns motion off"),
        intensity: z
          .number()
          .min(0)
          .max(2)
          .default(1)
          .describe("How far things move: press shrink, enter scale and slide. 0 keeps fades only"),
      })
      .strict(),
    icons: z
      .object({ weight: z.enum(ICON_WEIGHTS).default("regular").describe("Icon style: thin, light, regular, bold, fill or duotone") })
      .strict()
      .default({ weight: "regular" }),
    /**
     * Escape hatch: replace any generated token by path. Mode tokens take an @light or @dark suffix,
     * e.g. {"radius.md": {"value": 2, "unit": "px"}, "color.bg.accent@dark": "{color.accent.400}"}.
     */
    overrides: z.record(z.string(), z.unknown()).default({}),
  })
  .strict()

export type ThemeParams = z.output<typeof ThemeParams>
export type ThemeParamsInput = z.input<typeof ThemeParams>
