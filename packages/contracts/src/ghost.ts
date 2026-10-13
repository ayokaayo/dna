/**
 * Ghosts: the loading shape of a component, described with tokens.
 *
 * Every contract declares a ghost built from the same tokens the component
 * is built from (control heights, text styles, icon sizes, radii, gaps), so a
 * ghost matches its component in every theme and on every platform, and a
 * whole screen spec can be drawn as a loading state with no extra work.
 */
import type { z } from "zod"
import type { ControlSize, IconSize, Radius, Space, TextStyle } from "./tokens.ts"

type SpaceName = z.infer<typeof Space>
type TextStyleName = z.infer<typeof TextStyle>

/** A width or height, always in token terms. */
export type GhostLength =
  | "fill"
  /** The width of `chars` characters in a text style, plus `pad` on each side. */
  | { chars: number; style: TextStyleName; pad?: SpaceName }
  /** The height of `lines` lines of a text style, plus `pad` above and below. */
  | { lines: number; style: TextStyleName; pad?: SpaceName }
  | { control: z.infer<typeof ControlSize>; times?: number; plus?: SpaceName }
  | { icon: z.infer<typeof IconSize>; times?: number; plus?: SpaceName }
  | { space: SpaceName }

export type Ghost =
  /** Text: one bar per line at the style's size, wrapping to the available width unless wrap is false. */
  | { kind: "text"; style: TextStyleName; chars: number; wrap?: boolean }
  | { kind: "box"; width: GhostLength; height: GhostLength; radius: z.infer<typeof Radius> }
  | { kind: "row" | "column"; gap: SpaceName; align?: "start" | "center"; indent?: GhostLength; children: readonly Ghost[] }
  /** Layout and decoration (stacks, surfaces, dividers): drawn for real, with its children as ghosts. */
  | { kind: "frame" }
  /** Only the ghosts of `take` default-slot children starting at `from` (0), such as a dialog trigger's button or a tab's panel. */
  | { kind: "slot"; take: number; from?: number }
  /** Nothing while loading, such as a closed dialog. */
  | { kind: "none" }

/** What a ghost may read besides props: a text slot's string. */
export interface GhostContent {
  text?: string
}

const FOOT_CHARS = 40

/** A field: label line, control box, and a description or message line when the field has one. */
export function fieldGhost(o: { label?: string; height: GhostLength; foot?: string | undefined }): Ghost {
  return {
    kind: "column",
    gap: "2xs",
    children: [
      ...(o.label ? [{ kind: "text", style: "label.md", chars: o.label.length } as const] : []),
      { kind: "box", width: "fill", height: o.height, radius: "md" },
      ...(o.foot ? [{ kind: "text", style: "body.sm", chars: Math.min(o.foot.length, FOOT_CHARS * 3) } as const] : []),
    ],
  }
}

/** The line under a field: its message or description, whichever shows. */
export const footOf = (p: { message?: { text: string } | undefined; description?: string | undefined }) => p.message?.text ?? p.description
