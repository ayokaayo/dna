/**
 * Canvas pieces for a React Flow (xyflow) canvas. DNA does not depend on xyflow: these are class names and
 * small elements the app passes to it. See docs/canvas.md for the wiring.
 */
import type { ReactNode } from "react"

/** Class names to hand to xyflow. Each is a DNA utility built from tokens. */
export const canvasClass = {
  /** On the element around <ReactFlow>: dotted ground, and xyflow's own colour variables set to DNA tokens. */
  pane: "canvas-pane",
  /** Edge `className` for a branch that matters (the main path). */
  edgeStrong: "canvas-edge-strong",
  /** Edge `className` for an alternative or optional path: dashed. */
  edgeAlternative: "canvas-edge-alternative",
  /** Handle `className`: a square port on the node's edge. */
  handle: "canvas-handle",
  /** React Flow `noDragClassName`: pressing inside it never drags the node. CanvasNode's links carry it. */
  noDrag: "canvas-no-drag",
} as const

/** A label on an edge, such as a decision's yes or no. Render it inside xyflow's EdgeLabelRenderer. */
export function CanvasEdgeLabel({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "danger" }) {
  return (
    <span className={`canvas-edge-label inline-flex px-xs py-3xs font-text text-label-sm ${tone === "danger" ? "text-fg-danger" : "text-fg-default"}`} data-dna="CanvasEdgeLabel">
      {children}
    </span>
  )
}
