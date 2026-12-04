/**
 * Ghosts: what a component draws while its screen loads.
 *
 * The rule: a ghost stands in for content that is still coming, at a generic
 * size, never a copy of an example. So:
 *
 * - Content gets a ghost. Text is a bar (or a short paragraph) whose width
 *   comes from its text role, not from its words. Controls are a block at
 *   their real height and a standard width, so the page keeps its rhythm.
 * - Structure draws for real: layout, surfaces, dividers, icons, keycaps and
 *   spinners are known before any data arrives.
 * - Overlays and transient things draw nothing (dialogs, toasts, status dots),
 *   and wrappers draw only their child (a tooltip's or dialog trigger's button).
 * - Help text, messages and option descriptions are left out: a ghost shows
 *   the shape of a screen, not every line of it.
 *
 * Ghosts never read text props, which catalog.test.ts checks for every
 * contract, so a ghost cannot drift into a copy of its example.
 */
import type { z } from "zod"
import type { ControlSize, IconSize, Radius, Space, TextStyle } from "./tokens.ts"

type SpaceName = z.infer<typeof Space>
type TextStyleName = z.infer<typeof TextStyle>
type ControlSizeName = z.infer<typeof ControlSize>

/** Generic text widths, in characters of the text's own style. */
export const GHOST_WIDTHS = { word: 6, short: 12, medium: 24, long: 40 } as const
export type GhostWidth = keyof typeof GHOST_WIDTHS | "full"

/** A width or height, always in token terms. */
export type GhostLength =
  | "fill"
  /** A generic text width in a text style, plus `pad` on each side. */
  | { width: keyof typeof GHOST_WIDTHS; style: TextStyleName; pad?: SpaceName }
  /** The height of `lines` lines of a text style, plus `pad` above and below. */
  | { lines: number; style: TextStyleName; pad?: SpaceName }
  | { control: ControlSizeName; times?: number; plus?: SpaceName }
  | { icon: z.infer<typeof IconSize>; times?: number; plus?: SpaceName }
  | { space: SpaceName }

export type Ghost =
  /** Text: `lines` bars in the style's size; every bar is full width but the last, which is `width`. */
  | { kind: "text"; style: TextStyleName; width: GhostWidth; lines?: number }
  | { kind: "box"; width: GhostLength; height: GhostLength; radius: z.infer<typeof Radius> }
  /**
   * A group of ghosts. `panel` draws it inside the component's real box (a card's border and padding), so the
   * shape still reads; `inset` and `minHeight` match a boxless component's padding and height, such as a list row.
   */
  | {
      kind: "row" | "column"
      gap: SpaceName
      align?: "start" | "center"
      panel?: boolean
      inset?: { x: SpaceName; y: SpaceName }
      minHeight?: GhostLength
      children: readonly Ghost[]
    }
  /** Structure (layout, surfaces, dividers, icons): drawn for real, with its children as ghosts. */
  | { kind: "frame" }
  /** Only the ghosts of `take` default-slot children starting at `from` (0), such as a dialog trigger's button or a tab's panel. */
  | { kind: "slot"; take: number; from?: number }
  /** Nothing while loading: overlays and transient things. */
  | { kind: "none" }

/** A control: a block at its real height and a standard width (square when it shows only an icon). */
export function controlGhost(size: ControlSizeName, iconOnly = false): Ghost {
  const pad = size === "sm" ? "sm" : size === "md" ? "md" : "lg"
  return {
    kind: "box",
    width: iconOnly ? { control: size } : { width: "word", style: "label.md", pad },
    height: { control: size },
    radius: "md",
  }
}

/** A field: a short label bar (when the label shows) over a full-width box. Help text and messages are left out. */
export function fieldGhost(o: { label?: boolean; height: GhostLength }): Ghost {
  return {
    kind: "column",
    gap: "2xs",
    children: [
      ...(o.label === false ? [] : [{ kind: "text", style: "label.md", width: "short" } as const]),
      { kind: "box", width: "fill", height: o.height, radius: "md" },
    ],
  }
}

/** A choice with a mark before its label (checkbox, radio, switch): the mark's box, then a medium label bar. */
export function choiceGhost(mark: { width: GhostLength; height: GhostLength; radius: z.infer<typeof Radius> }): Ghost {
  return {
    kind: "row",
    gap: "xs",
    align: "center",
    children: [{ kind: "box", ...mark }, { kind: "text", style: "label.md", width: "medium" }],
  }
}

/** Text by role: labels are short, headings medium, body text a two-line paragraph. */
export function textGhost(style: TextStyleName, oneLine = false): Ghost {
  if (style.startsWith("body")) return oneLine ? { kind: "text", style, width: "long" } : { kind: "text", style, width: "medium", lines: 2 }
  if (style.startsWith("label")) return { kind: "text", style, width: "short" }
  return { kind: "text", style, width: "medium" }
}
