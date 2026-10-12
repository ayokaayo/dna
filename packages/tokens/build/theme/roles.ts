/**
 * Semantic colour roles, written as rules rather than fixed values.
 *
 * Each role names a preferred step on a generated scale. When a role has a
 * contrast requirement, the generator walks the scale from that step until
 * the requirement is met, so any theme parameters produce a readable theme or
 * fail the build with the role that could not be satisfied.
 */

/**
 * Scales a role can point at. "accent" is the brand scale (the master colour, or grey without one);
 * the status scales are whichever palette colours the theme assigns to them.
 */
export type Scale = "neutral" | "accent" | "danger" | "success" | "warning" | "info"
export type Ref = readonly [Scale, number]

/** "text" means the theme's minContrast; "ui" is the WCAG 3:1 minimum for borders and focus rings. */
export type Min = "text" | "ui"

export type RoleRule =
  | {
      ref: Ref
      against?: string
      min?: Min
      /** Background roles that carry text: white or near-black text must reach the text minimum on it. */
      carriesText?: true
    }
  | { pick: readonly Ref[]; against: string; min: Min }
  | { shift: string; by: number }
  | { alpha: number }

export type Mode = "light" | "dark"

/** Order matters: a rule may only refer to roles defined above it. */
export const ROLES: Record<Mode, Record<string, RoleRule>> = {
  light: {
    "bg.canvas": { ref: ["neutral", 50] },
    "bg.surface": { ref: ["neutral", 0] },
    "bg.raised": { ref: ["neutral", 0] },
    "bg.sunken": { ref: ["neutral", 100] },
    "bg.neutral": { ref: ["neutral", 100] },
    "bg.neutral-hover": { shift: "bg.neutral", by: 1 },
    // The accent control's edge carries the 3:1 boundary check (border.accent), so a theme may use a light fill.
    "bg.accent": { ref: ["accent", 600], carriesText: true },
    "bg.accent-hover": { shift: "bg.accent", by: 1 },
    "bg.accent-active": { shift: "bg.accent", by: 2 },
    "bg.accent-focus": { shift: "bg.accent", by: 3 },
    "bg.danger": { ref: ["danger", 600], against: "bg.surface", min: "ui", carriesText: true },
    "bg.danger-hover": { shift: "bg.danger", by: 1 },
    "fg.default": { ref: ["neutral", 900], against: "bg.canvas", min: "text" },
    "fg.muted": { ref: ["neutral", 600], against: "bg.canvas", min: "text" },
    "fg.subtle": { ref: ["neutral", 500], against: "bg.surface", min: "ui" },
    "fg.disabled": { ref: ["neutral", 400] },
    "fg.on-accent": { pick: [["neutral", 0], ["neutral", 950]], against: "bg.accent", min: "text" },
    "fg.on-danger": { pick: [["neutral", 0], ["neutral", 950]], against: "bg.danger", min: "text" },
    "fg.accent": { ref: ["accent", 600], against: "bg.canvas", min: "text" },
    "fg.danger": { ref: ["danger", 600], against: "bg.canvas", min: "text" },
    "fg.success": { ref: ["success", 600], against: "bg.canvas", min: "text" },
    "fg.warning": { ref: ["warning", 600], against: "bg.canvas", min: "text" },
    "fg.info": { ref: ["info", 600], against: "bg.canvas", min: "text" },
    "border.default": { ref: ["neutral", 200] },
    "border.strong": { ref: ["neutral", 500], against: "bg.surface", min: "ui" },
    // Control strokes, by state. Idle is the lightest grey that still shows the control's edge at 3:1.
    "border.control": { ref: ["neutral", 450], against: "bg.surface", min: "ui" },
    "border.control-hover": { ref: ["neutral", 600], against: "bg.surface", min: "ui" },
    "border.focus": { ref: ["accent", 700], against: "bg.surface", min: "ui" },
    "border.danger": { ref: ["danger", 500], against: "bg.surface", min: "ui" },
    "border.accent": { ref: ["accent", 600], against: "bg.surface", min: "ui" },
    "overlay.scrim": { alpha: 0.2 },
  },
  dark: {
    "bg.canvas": { ref: ["neutral", 950] },
    "bg.surface": { ref: ["neutral", 900] },
    "bg.raised": { ref: ["neutral", 800] },
    "bg.sunken": { ref: ["neutral", 950] },
    "bg.neutral": { ref: ["neutral", 800] },
    "bg.neutral-hover": { shift: "bg.neutral", by: -1 },
    "bg.accent": { ref: ["accent", 400], carriesText: true },
    "bg.accent-hover": { shift: "bg.accent", by: -1 },
    "bg.accent-active": { shift: "bg.accent", by: -2 },
    "bg.accent-focus": { shift: "bg.accent", by: -3 },
    "bg.danger": { ref: ["danger", 400], against: "bg.surface", min: "ui", carriesText: true },
    "bg.danger-hover": { shift: "bg.danger", by: -1 },
    "fg.default": { ref: ["neutral", 50], against: "bg.raised", min: "text" },
    "fg.muted": { ref: ["neutral", 300], against: "bg.raised", min: "text" },
    "fg.subtle": { ref: ["neutral", 400], against: "bg.surface", min: "ui" },
    "fg.disabled": { ref: ["neutral", 600] },
    "fg.on-accent": { pick: [["neutral", 0], ["neutral", 950]], against: "bg.accent", min: "text" },
    "fg.on-danger": { pick: [["neutral", 0], ["neutral", 950]], against: "bg.danger", min: "text" },
    "fg.accent": { ref: ["accent", 300], against: "bg.raised", min: "text" },
    "fg.danger": { ref: ["danger", 300], against: "bg.raised", min: "text" },
    "fg.success": { ref: ["success", 300], against: "bg.raised", min: "text" },
    "fg.warning": { ref: ["warning", 300], against: "bg.raised", min: "text" },
    "fg.info": { ref: ["info", 300], against: "bg.raised", min: "text" },
    "border.default": { ref: ["neutral", 800] },
    "border.strong": { ref: ["neutral", 500], against: "bg.surface", min: "ui" },
    "border.control": { ref: ["neutral", 600], against: "bg.surface", min: "ui" },
    "border.control-hover": { ref: ["neutral", 400], against: "bg.surface", min: "ui" },
    "border.focus": { ref: ["accent", 200], against: "bg.surface", min: "ui" },
    "border.danger": { ref: ["danger", 400], against: "bg.surface", min: "ui" },
    "border.accent": { ref: ["accent", 400], against: "bg.surface", min: "ui" },
    "overlay.scrim": { alpha: 0.4 },
  },
}
