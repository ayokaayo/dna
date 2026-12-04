# Canvas: wiring DNA into React Flow

Bloc's presentation canvas uses React Flow (`@xyflow/react`, v12). DNA does not depend on it: DNA draws the nodes and themes the canvas through class names and xyflow's own CSS variables. Bloc owns the canvas, its layout and its routes.

## Setup in Bloc

```css
/* Import xyflow's base styles, not style.css: base.css reads the --xy-* variables DNA sets. */
@import "@xyflow/react/dist/base.css";
@import "@dna/web/styles.css";
```

```tsx
import { ReactFlow, Handle, Position, BaseEdge, EdgeLabelRenderer, getSmoothStepPath, type NodeProps, type EdgeProps } from "@xyflow/react"
import { CanvasNode, CanvasEdgeLabel, canvasClass } from "@dna/web"

// A custom node: DNA draws the box, xyflow adds the handles.
function DnaNode({ data, selected }: NodeProps) {
  return (
    <>
      <Handle type="target" position={Position.Left} className={canvasClass.handle} />
      <CanvasNode {...data} isSelected={selected} />
      <Handle type="source" position={Position.Right} className={canvasClass.handle} />
    </>
  )
}

// An edge with a label, such as a decision's yes or no.
function LabelledEdge(props: EdgeProps) {
  const [path, x, y] = getSmoothStepPath(props)
  return (
    <>
      <BaseEdge path={path} markerEnd={props.markerEnd} />
      {props.label && (
        <EdgeLabelRenderer>
          <div style={{ position: "absolute", transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }}>
            <CanvasEdgeLabel>{props.label}</CanvasEdgeLabel>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
}

<div className={canvasClass.pane} style={{ height: "100vh" }}>
  <ReactFlow
    nodes={nodes}
    edges={edges}
    nodeTypes={{ dna: DnaNode }}
    edgeTypes={{ labelled: LabelledEdge }}
    noDragClassName={canvasClass.noDrag}
    fitView
  />
</div>
```

## What DNA gives

| Piece | Use |
| --- | --- |
| `CanvasNode` | The node. Kinds: screen, flow, decision (strong edge), state (filled), doc, alternative (dashed). Links open in a new tab and never start a drag. |
| `canvasClass.pane` | The wrapper: dotted ground, and every `--xy-*` colour (edges, handles, selection, minimap) set to DNA tokens. |
| `canvasClass.edgeStrong` | Edge `className` for the main path: thicker, in the text colour. |
| `canvasClass.edgeAlternative` | Edge `className` for an optional or alternative path: dashed. |
| `canvasClass.handle` | Handle `className`: a small square port. |
| `CanvasEdgeLabel` | A boxed label for an edge, inside `EdgeLabelRenderer`. |

Skip xyflow's `<Background>`: the pane draws the dots at a fixed screen-space `space.xl` interval (32 px in Zero), with a `space.3xs / 2` radius and 25% of the strong border colour. This keeps the grid quiet at overview and reading zoom levels, including themes with heavy control strokes. Edge markers take a colour attribute that cannot read CSS variables; use `markerEnd: { type: MarkerType.ArrowClosed, color: "currentColor" }` or leave them off.

Keep a plain index page beside the canvas for reviewers on a phone: a list of the same nodes as `Card`s.

For aligned diagrams, use `size="md" height="uniform"` on every `CanvasNode`. The shared height is two thirds of `size.dialog.sm`, so widths and heights scale together with the theme's typography. Keep descriptions short; long content can scroll instead of being clipped. Set React Flow's `nodesDraggable={false}` and `nodesFocusable={false}` for a presentation with fixed positions, while keeping links, panning and zoom available.
