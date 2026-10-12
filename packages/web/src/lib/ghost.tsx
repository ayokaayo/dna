/**
 * Draws a contract's ghost (its loading shape) with tokens. Text ghosts are
 * real, invisible text with a fill behind each line, so they wrap exactly
 * where the real text would.
 */
import type { Ghost, GhostLength } from "@dna/contracts"
import type { CSSProperties, ReactNode } from "react"
import { textStyle } from "./text.ts"

const v = (group: string, name: string) => `var(--dna-${group}-${name.replace(".", "-")})`
const textVar = (style: string, prop: "font-size" | "line-height") => `var(--dna-text-${style.replace(".", "-")}-${prop})`
const radius: Record<string, string> = { none: "rounded-none", sm: "rounded-sm", md: "rounded-md", lg: "rounded-lg", xl: "rounded-xl", full: "rounded-full" }

/** Words of varying length adding up to about `chars` characters, so wrapped lines end raggedly like text. */
export function ghostWords(chars: number): string {
  const lengths = [5, 3, 7, 4, 6, 2, 8, 4]
  const words: string[] = []
  let used = 0
  for (let i = 0; used < chars; i++) {
    const n = Math.min(lengths[i % lengths.length]!, Math.max(1, chars - used))
    words.push("x".repeat(n))
    used += n + 1
  }
  return words.join(" ")
}

function length(l: GhostLength): string {
  if (l === "fill") return "100%"
  if ("chars" in l) return `calc(${l.chars}ch + 2 * ${l.pad ? v("space", l.pad) : "0px"})`
  if ("lines" in l) return `calc(${l.lines} * ${textVar(l.style, "line-height")} * ${textVar(l.style, "font-size")} + 2 * ${l.pad ? v("space", l.pad) : "0px"})`
  const plus = (p?: string) => (p ? ` + ${v("space", p)}` : "")
  if ("control" in l) return `calc(${v("size-control", l.control)} * ${l.times ?? 1}${plus(l.plus)})`
  if ("icon" in l) return `calc(${v("size-icon", l.icon)} * ${l.times ?? 1}${plus(l.plus)})`
  return v("space", l.space)
}

/** The font a length is measured in: ch and line units need the style's font on the element. */
const fontOf = (l: GhostLength) => (typeof l === "object" && ("chars" in l || "lines" in l) ? textStyle[l.style] : "")

export const ghostFill = "bg-bg-neutral motion-ghost"

/** A ghost with a frame or slot inside it needs the spec renderer; `frame` draws those parts. */
export function GhostView({ ghost, frame }: { ghost: Ghost; frame?: (g: Extract<Ghost, { kind: "frame" | "slot" }>) => ReactNode }): ReactNode {
  switch (ghost.kind) {
    case "none":
      return null
    case "frame":
    case "slot":
      return frame?.(ghost) ?? null
    case "text":
      return (
        <span className={`block ${textStyle[ghost.style]} ${ghost.wrap === false ? "whitespace-nowrap overflow-hidden" : ""}`} data-ghost="text">
          <span className={`text-transparent rounded-sm [box-decoration-break:clone] select-none ${ghostFill}`}>{ghostWords(ghost.chars)}</span>
        </span>
      )
    case "box": {
      const style: CSSProperties = { width: length(ghost.width), height: length(ghost.height), maxWidth: "100%" }
      const font = fontOf(ghost.width) || fontOf(ghost.height)
      return <span className={`block shrink-0 ${font} ${radius[ghost.radius]} ${ghostFill}`} style={style} data-ghost="box" />
    }
    case "row":
    case "column":
      return (
        <span
          className={`flex min-w-none ${ghost.kind === "row" ? `flex-row flex-wrap ${ghost.align === "center" ? "items-center" : "items-start"}` : "flex-col items-stretch"}`}
          style={{ gap: v("space", ghost.gap), ...(ghost.indent && { paddingInlineStart: length(ghost.indent) }) }}
        >
          {ghost.children.map((g, i) => (
            <GhostView key={i} ghost={g} {...(frame && { frame })} />
          ))}
        </span>
      )
  }
}
