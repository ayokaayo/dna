/**
 * Draws a contract's ghost (its loading shape) with tokens. A text ghost is a
 * bar per line, as tall as the style's letters and spaced by its line height,
 * at a generic width (see GHOST_WIDTHS in @dna/contracts).
 */
import { GHOST_WIDTHS, type Ghost, type GhostLength, type GhostWidth } from "@dna/contracts"
import type { CSSProperties, ReactNode } from "react"
import { textStyle } from "./text.ts"

const v = (group: string, name: string) => `var(--dna-${group}-${name.replace(".", "-")})`
const textVar = (style: string, prop: "font-size" | "line-height") => `var(--dna-text-${style.replace(".", "-")}-${prop})`
const radius: Record<string, string> = { none: "rounded-none", sm: "rounded-sm", md: "rounded-md", lg: "rounded-lg", xl: "rounded-xl", full: "rounded-full" }

function length(l: GhostLength): string {
  if (l === "fill") return "100%"
  if ("width" in l) return `calc(${GHOST_WIDTHS[l.width]}ch + 2 * ${l.pad ? v("space", l.pad) : "0px"})`
  if ("lines" in l) return `calc(${l.lines} * ${textVar(l.style, "line-height")} * ${textVar(l.style, "font-size")} + 2 * ${l.pad ? v("space", l.pad) : "0px"})`
  const plus = (p?: string) => (p ? ` + ${v("space", p)}` : "")
  if ("control" in l) return `calc(${v("size-control", l.control)} * ${l.times ?? 1}${plus(l.plus)})`
  if ("icon" in l) return `calc(${v("size-icon", l.icon)} * ${l.times ?? 1}${plus(l.plus)})`
  return v("space", l.space)
}

/** The font a length is measured in: ch and line units need the style's font on the element. */
const fontOf = (l: GhostLength) => (typeof l === "object" && ("width" in l || "lines" in l) ? textStyle[l.style] : "")

const textWidth = (w: GhostWidth) => (w === "full" ? "100%" : `${GHOST_WIDTHS[w]}ch`)

export const ghostFill = "bg-bg-neutral motion-ghost"

/** A ghost with a frame or slot inside it needs the spec renderer; `frame` draws those parts. */
export function GhostView({ ghost, frame }: { ghost: Ghost; frame?: (g: Extract<Ghost, { kind: "frame" | "slot" }>) => ReactNode }): ReactNode {
  switch (ghost.kind) {
    case "none":
      return null
    case "frame":
    case "slot":
      return frame?.(ghost) ?? null
    case "text": {
      const lines = ghost.lines ?? 1
      return (
        <span className={`flex flex-col ${textStyle[ghost.style]}`} data-ghost="text">
          {Array.from({ length: lines }, (_, i) => (
            <span key={i} className="flex items-center h-[1lh]">
              <span className={`block h-[0.75em] rounded-sm ${ghostFill}`} style={{ width: textWidth(i < lines - 1 ? "full" : ghost.width), maxWidth: "100%" }} />
            </span>
          ))}
        </span>
      )
    }
    case "box": {
      const style: CSSProperties = { width: length(ghost.width), height: length(ghost.height), maxWidth: "100%" }
      const font = fontOf(ghost.width) || fontOf(ghost.height)
      return <span className={`block shrink-0 ${font} ${radius[ghost.radius]} ${ghostFill}`} style={style} data-ghost="box" />
    }
    case "row":
    case "column":
      return (
        <span
          className={`flex min-w-none ${ghost.panel ? "p-md bg-bg-surface stroke border-border-default rounded-md" : ""} ${ghost.kind === "row" ? `flex-row flex-wrap ${ghost.align === "center" ? "items-center" : "items-start"}` : "flex-col items-stretch"}`}
          style={{
            gap: v("space", ghost.gap),
            ...(ghost.inset && { padding: `${v("space", ghost.inset.y)} ${v("space", ghost.inset.x)}` }),
            ...(ghost.minHeight && { minHeight: length(ghost.minHeight) }),
          }}
        >
          {ghost.children.map((g, i) => (
            <GhostView key={i} ghost={g} {...(frame && { frame })} />
          ))}
        </span>
      )
  }
}
