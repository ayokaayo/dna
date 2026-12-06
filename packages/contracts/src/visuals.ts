/** Library-owned geometry, never an agent-facing drawing API. Both renderers
 * consume the same scenes; only semantic paint, corner and stroke tokens vary. */
export type VisualPaint = "paper" | "soft" | "ink" | "line" | "accent" | "none"
type Paint = { fill: VisualPaint; stroke?: VisualPaint; transform?: string }
export type VisualShape = Paint & (
  | { kind: "rect"; x: number; y: number; width: number; height: number; rounded?: boolean }
  | { kind: "circle"; cx: number; cy: number; r: number }
  | { kind: "path"; d: string }
)
export type RecipeName = "workspace" | "documents" | "growth"
export interface VisualScene { width: number; height: number; shapes: readonly VisualShape[] }

const rect = (x: number, y: number, width: number, height: number, fill: VisualPaint, stroke?: VisualPaint): VisualShape =>
  ({ kind: "rect", x, y, width, height, rounded: true, fill, ...(stroke && { stroke }) })

const RECIPES: Record<RecipeName, readonly VisualShape[]> = {
  workspace: [
    { ...rect(58, 36, 198, 118, "paper", "line"), transform: "rotate(-9 157 95)" },
    { ...rect(82, 56, 110, 6, "soft"), transform: "rotate(-9 157 95)" },
    rect(44, 75, 224, 108, "paper", "line"),
    rect(61, 93, 24, 24, "soft"),
    { kind: "path", d: "M67 105 L72 110 L80 100", fill: "none", stroke: "accent" },
    rect(95, 97, 135, 7, "ink"), rect(95, 111, 96, 5, "soft"),
    rect(61, 132, 162, 5, "soft"), rect(61, 143, 110, 5, "soft"),
    { kind: "circle", cx: 68, cy: 164, r: 7, fill: "accent" },
    { kind: "circle", cx: 86, cy: 164, r: 7, fill: "soft", stroke: "line" },
    { kind: "circle", cx: 104, cy: 164, r: 7, fill: "soft", stroke: "line" },
    rect(198, 158, 52, 12, "soft"),
  ],
  documents: [
    { ...rect(79, 37, 120, 145, "paper", "line"), transform: "rotate(-12 139 110)" },
    { ...rect(145, 24, 114, 148, "paper", "line"), transform: "rotate(8 202 98)" },
    rect(105, 44, 120, 142, "paper", "line"),
    rect(122, 63, 48, 9, "accent"),
    rect(122, 87, 84, 6, "ink"), rect(122, 101, 68, 6, "soft"),
    rect(122, 123, 84, 40, "soft"),
    { kind: "path", d: "M130 151 L146 136 L159 146 L179 129 L198 151Z", fill: "accent" },
  ],
  growth: [
    rect(52, 45, 216, 137, "paper", "line"),
    rect(72, 64, 80, 6, "ink"), rect(72, 78, 114, 5, "soft"),
    rect(75, 132, 34, 32, "soft"), rect(120, 112, 34, 52, "soft"),
    rect(165, 92, 34, 72, "soft"), rect(210, 72, 34, 92, "accent"),
    { kind: "path", d: "M73 119 L118 96 L163 79 L203 52", fill: "none", stroke: "accent" },
    { kind: "path", d: "M187 53 L203 52 L200 68", fill: "none", stroke: "accent" },
  ],
}

export function illustrationScene(recipe: RecipeName): VisualScene {
  return { width: 320, height: 210, shapes: RECIPES[recipe] }
}

/** Illustrative content inside a cover, not actual application data. */
export const COVER_ART: Record<"wireframe" | "chart", VisualScene> = {
  wireframe: { width: 320, height: 130, shapes: [
    rect(8, 6, 304, 118, "paper", "line"),
    rect(8, 6, 304, 18, "soft"),
    rect(20, 12, 42, 5, "ink"),
    rect(20, 36, 56, 76, "soft"),
    rect(88, 36, 92, 7, "ink"),
    rect(88, 52, 208, 5, "soft"),
    rect(88, 68, 62, 44, "soft", "line"),
    rect(162, 68, 62, 44, "soft", "line"),
    rect(236, 68, 60, 44, "accent"),
  ] },
  chart: { width: 320, height: 130, shapes: [
    rect(8, 6, 304, 118, "paper", "line"),
    rect(24, 20, 92, 6, "ink"),
    { kind: "path", d: "M28 40 L28 108 L292 108", fill: "none", stroke: "line" },
    rect(48, 82, 40, 26, "soft"),
    rect(112, 66, 40, 42, "soft"),
    rect(176, 50, 40, 58, "soft"),
    rect(240, 36, 40, 72, "accent"),
  ] },
}
