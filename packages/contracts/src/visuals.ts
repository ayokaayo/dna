/** Library-owned geometry, never an agent-facing drawing API. Both renderers
 * consume the same scenes; only semantic paint, corner and stroke tokens vary. */
export type VisualPaint = "paper" | "soft" | "ink" | "line" | "accent" | "none"
type Paint = { fill: VisualPaint; stroke?: VisualPaint; transform?: string }
export type VisualShape = Paint & (
  | { kind: "rect"; x: number; y: number; width: number; height: number; rounded?: boolean }
  | { kind: "circle"; cx: number; cy: number; r: number }
  | { kind: "path"; d: string }
)
export type MotifName = "sparkle" | "orbit" | "petals"
export type RecipeName = "workspace" | "documents" | "growth"
export interface VisualScene { width: number; height: number; shapes: readonly VisualShape[] }

const rect = (x: number, y: number, width: number, height: number, fill: VisualPaint, stroke?: VisualPaint): VisualShape =>
  ({ kind: "rect", x, y, width, height, rounded: true, fill, ...(stroke && { stroke }) })

export const MOTIFS: Record<MotifName, VisualScene> = {
  sparkle: { width: 24, height: 24, shapes: [{ kind: "path", d: "M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0Z", fill: "accent" }] },
  orbit: { width: 24, height: 24, shapes: [
    { kind: "circle", cx: 12, cy: 12, r: 8, fill: "none", stroke: "accent" },
    { kind: "circle", cx: 19, cy: 6, r: 4, fill: "accent" },
    { kind: "circle", cx: 4, cy: 18, r: 2, fill: "accent" },
  ] },
  petals: { width: 24, height: 24, shapes: [
    { kind: "path", d: "M12 12 C-6 12 0 -6 12 12 C12 -6 30 0 12 12 C30 12 24 30 12 12 C12 30 -6 24 12 12Z", fill: "accent" },
  ] },
}

const RECIPES: Record<RecipeName, readonly VisualShape[]> = {
  workspace: [
    { kind: "circle", cx: 154, cy: 106, r: 80, fill: "soft" },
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
    { kind: "circle", cx: 158, cy: 104, r: 82, fill: "soft" },
    { ...rect(79, 37, 120, 145, "paper", "line"), transform: "rotate(-12 139 110)" },
    { ...rect(145, 24, 114, 148, "paper", "line"), transform: "rotate(8 202 98)" },
    rect(105, 44, 120, 142, "paper", "line"),
    rect(122, 63, 48, 9, "accent"),
    rect(122, 87, 84, 6, "ink"), rect(122, 101, 68, 6, "soft"),
    rect(122, 123, 84, 40, "soft"),
    { kind: "path", d: "M130 151 L146 136 L159 146 L179 129 L198 151Z", fill: "accent" },
  ],
  growth: [
    { kind: "circle", cx: 158, cy: 103, r: 82, fill: "soft" },
    rect(52, 45, 216, 137, "paper", "line"),
    rect(72, 64, 80, 6, "ink"), rect(72, 78, 114, 5, "soft"),
    rect(75, 132, 34, 32, "soft"), rect(120, 112, 34, 52, "soft"),
    rect(165, 92, 34, 72, "soft"), rect(210, 72, 34, 92, "accent"),
    { kind: "path", d: "M73 119 L118 96 L163 79 L203 52", fill: "none", stroke: "accent" },
    { kind: "path", d: "M187 53 L203 52 L200 68", fill: "none", stroke: "accent" },
  ],
}

export function illustrationScene(recipe: RecipeName, motif: MotifName): VisualScene {
  return { width: 320, height: 210, shapes: [
    ...RECIPES[recipe],
    ...MOTIFS[motif].shapes.map(s => ({ ...s, transform: "translate(254 22) scale(1.8)" })),
    ...MOTIFS[motif].shapes.map(s => ({ ...s, transform: "translate(26 168) scale(0.65)" })),
  ] }
}

export const COVER_ART: Record<"orbit" | "blocks", VisualScene> = {
  orbit: { width: 320, height: 130, shapes: [
    { kind: "circle", cx: 224, cy: 70, r: 56, fill: "accent" },
    { kind: "circle", cx: 224, cy: 70, r: 30, fill: "soft" },
    { kind: "rect", x: 264, y: 2, width: 38, height: 126, fill: "ink", transform: "rotate(6 283 65)" },
    ...MOTIFS.sparkle.shapes.map(s => ({ ...s, transform: "translate(36 70) scale(1.4)" })),
  ] },
  blocks: { width: 320, height: 130, shapes: [
    { kind: "rect", x: 20, y: 72, width: 88, height: 56, fill: "accent" },
    { kind: "rect", x: 112, y: 40, width: 88, height: 88, fill: "ink" },
    { kind: "rect", x: 204, y: 8, width: 88, height: 120, fill: "accent" },
    { kind: "circle", cx: 64, cy: 38, r: 22, fill: "accent" },
  ] },
}
