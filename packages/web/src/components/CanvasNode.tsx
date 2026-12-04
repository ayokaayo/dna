import { CanvasNodeContract, type InputPropsOf } from "@dna/contracts"
import { useId, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { textStyle } from "../lib/text.ts"
import { Badge } from "./Badge.tsx"
import { ICONS } from "./Icon.tsx"
import { Link } from "./Link.tsx"

export type CanvasNodeProps = InputPropsOf<typeof CanvasNodeContract> & {
  /** The canvas marks a selected node; React Flow passes `selected` to custom nodes. */
  isSelected?: boolean
  /** Anything extra under the description, such as a Sparkline. Handles belong to the canvas library, outside this. */
  children?: ReactNode
}

type Kind = ReturnType<typeof CanvasNodeContract.props.parse>["kind"]

const KIND: Record<Kind, { word: string; icon: keyof typeof ICONS }> = {
  screen: { word: "Screen", icon: "image" },
  flow: { word: "Step", icon: "arrow-right" },
  decision: { word: "Decision", icon: "help" },
  state: { word: "State", icon: "info" },
  doc: { word: "Document", icon: "file" },
  alternative: { word: "Alternative", icon: "copy" },
}

/**
 * A node for a presentation canvas. It draws the box only: the canvas (React Flow in Bloc) positions it and adds
 * handles. Links carry canvas-no-drag, so pressing one opens it instead of dragging the node; give React Flow
 * noDragClassName="canvas-no-drag". See docs/canvas.md.
 */
export function CanvasNode(props: CanvasNodeProps) {
  const p = parseProps(CanvasNodeContract, props)
  const titleId = useId()
  const kind = KIND[p.kind]
  const Glyph = ICONS[kind.icon]
  return (
    <article
      aria-labelledby={titleId}
      className={`canvas-node relative flex flex-col min-w-none bg-bg-surface text-fg-default ${p.size === "sm" ? "canvas-node-sm" : "w-dialog-sm"} ${p.height === "uniform" ? "canvas-node-uniform" : ""}`}
      data-kind={p.kind}
      data-selected={props.isSelected ? "" : undefined}
      data-dna="CanvasNode"
    >
      <EnclosedContext value>
        {p.thumbnail && <img src={p.thumbnail.src} alt={p.thumbnail.alt} className="canvas-node-thumb block w-full" />}
        <div className={`flex flex-col gap-xs p-md ${p.height === "uniform" ? "flex-1" : ""}`}>
          <div className="flex items-center gap-xs font-text text-label-sm text-fg-muted">
            <Glyph aria-hidden className="size-icon-sm shrink-0" size="1em" />
            <span className="truncate">
              {p.eyebrow ? (
                <>
                  <span className="sr-only">{kind.word}: </span>
                  {p.eyebrow}
                </>
              ) : (
                kind.word
              )}
            </span>
          </div>
          <div className="flex items-start gap-xs">
            <h3 id={titleId} className={`${textStyle["heading.sm"]} flex-1 min-w-none`}>
              {p.title}
            </h3>
            {p.status && <Badge label={p.status.label} tone={p.status.tone} />}
          </div>
          {p.description && <p className="font-text text-body-sm text-fg-muted">{p.description}</p>}
          {props.children}
          {p.links.length > 0 && (
            <div className={`canvas-no-drag flex flex-wrap gap-sm pt-2xs ${p.height === "uniform" ? "mt-auto" : ""}`}>
              {p.links.map((l) => (
                <Link key={l.href} label={l.label} href={l.href} external style="label.sm" />
              ))}
            </div>
          )}
        </div>
      </EnclosedContext>
    </article>
  )
}
