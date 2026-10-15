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
      /** Used when no step of the scale meets the requirement, e.g. a tint too light for a strict contrast target. */
      fallback?: Ref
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
    // Fields at rest (text fields, selects, unchecked boxes): a light grey that turns to bg.surface while focused.
    "bg.field": { ref: ["neutral", 100] },
    // Loading ghosts: a step darker than fields and neutral fills, so a ghost still shows on a white surface or the canvas.
    "bg.ghost": { ref: ["neutral", 200] },
    // The accent control's edge carries the 3:1 boundary check (border.accent), so a theme may use a light fill.
    "bg.accent": { ref: ["accent", 600], carriesText: true },
    "bg.accent-hover": { shift: "bg.accent", by: 1 },
    "bg.accent-active": { shift: "bg.accent", by: 2 },
    "bg.accent-focus": { shift: "bg.accent", by: 3 },
    "bg.danger": { ref: ["danger", 600], against: "bg.surface", min: "ui", carriesText: true },
    "bg.danger-hover": { shift: "bg.danger", by: 1 },
    // Solid success: the checked checkbox and the switch when on. Its mark (fg.on-success) is checked like text.
    "bg.success": { ref: ["success", 600], against: "bg.surface", min: "ui", carriesText: true },
    "fg.default": { ref: ["neutral", 900], against: "bg.canvas", min: "text" },
    "fg.muted": { ref: ["neutral", 600], against: "bg.canvas", min: "text" },
    // Subtle is still text (placeholders, timestamps, hints), and it sits on fields too, so it is proved as text against the field.
    "fg.subtle": { ref: ["neutral", 500], against: "bg.field", min: "text" },
    "fg.disabled": { ref: ["neutral", 400] },
    "fg.on-accent": { pick: [["neutral", 0], ["neutral", 950]], against: "bg.accent", min: "text" },
    "fg.on-danger": { pick: [["neutral", 0], ["neutral", 950]], against: "bg.danger", min: "text" },
    "fg.on-success": { pick: [["neutral", 0], ["neutral", 950]], against: "bg.success", min: "text" },
    "fg.accent": { ref: ["accent", 600], against: "bg.canvas", min: "text" },
    "fg.danger": { ref: ["danger", 600], against: "bg.canvas", min: "text" },
    "fg.success": { ref: ["success", 600], against: "bg.canvas", min: "text" },
    "fg.warning": { ref: ["warning", 600], against: "bg.canvas", min: "text" },
    "fg.info": { ref: ["info", 600], against: "bg.canvas", min: "text" },
    // Status dots carry two colours: the tone's mark and a 1px ring two steps darker, in both modes.
    "border.mark-neutral": { shift: "fg.subtle", by: 2 },
    "border.mark-accent": { shift: "fg.accent", by: 2 },
    "border.mark-danger": { shift: "fg.danger", by: 2 },
    "border.mark-success": { shift: "fg.success", by: 2 },
    "border.mark-warning": { shift: "fg.warning", by: 2 },
    "border.mark-info": { shift: "fg.info", by: 2 },
    // Faint tinted fills for badges and similar: walked so the tone's text keeps the text minimum on them.
    "bg.accent-subtle": { ref: ["accent", 100], against: "fg.accent", min: "text", fallback: ["neutral", 0] },
    "bg.danger-subtle": { ref: ["danger", 100], against: "fg.danger", min: "text", fallback: ["neutral", 0] },
    "bg.success-subtle": { ref: ["success", 100], against: "fg.success", min: "text", fallback: ["neutral", 0] },
    "bg.warning-subtle": { ref: ["warning", 100], against: "fg.warning", min: "text", fallback: ["neutral", 0] },
    "bg.info-subtle": { ref: ["info", 100], against: "fg.info", min: "text", fallback: ["neutral", 0] },
    "border.default": { ref: ["neutral", 200] },
    // Backdrop patterns (dots, grid, diagonal lines) on a Surface: decoration only, so no contrast minimum.
    "border.pattern": { ref: ["neutral", 200] },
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
    // One step lighter than bg.raised, so neutral fills (hovers, disabled controls, avatars) still show on dialogs and sheets.
    "bg.neutral": { ref: ["neutral", 700] },
    "bg.neutral-hover": { shift: "bg.neutral", by: -1 },
    // Fields rest a step lighter than the surface, so they read on the canvas too; focused, they settle to bg.surface.
    "bg.field": { ref: ["neutral", 800] },
    "bg.ghost": { ref: ["neutral", 700] },
    "bg.accent": { ref: ["accent", 400], carriesText: true },
    "bg.accent-hover": { shift: "bg.accent", by: -1 },
    "bg.accent-active": { shift: "bg.accent", by: -2 },
    "bg.accent-focus": { shift: "bg.accent", by: -3 },
    "bg.danger": { ref: ["danger", 400], against: "bg.surface", min: "ui", carriesText: true },
    "bg.danger-hover": { shift: "bg.danger", by: -1 },
    "bg.success": { ref: ["success", 400], against: "bg.surface", min: "ui", carriesText: true },
    "fg.default": { ref: ["neutral", 50], against: "bg.raised", min: "text" },
    "fg.muted": { ref: ["neutral", 300], against: "bg.raised", min: "text" },
    "fg.subtle": { ref: ["neutral", 400], against: "bg.field", min: "text" },
    // At 600, disabled text fell to 1.4:1 on a disabled button's neutral fill; 500 keeps the ~2:1 that light mode has.
    "fg.disabled": { ref: ["neutral", 500] },
    "fg.on-accent": { pick: [["neutral", 0], ["neutral", 950]], against: "bg.accent", min: "text" },
    "fg.on-danger": { pick: [["neutral", 0], ["neutral", 950]], against: "bg.danger", min: "text" },
    "fg.on-success": { pick: [["neutral", 0], ["neutral", 950]], against: "bg.success", min: "text" },
    "fg.accent": { ref: ["accent", 300], against: "bg.raised", min: "text" },
    "fg.danger": { ref: ["danger", 300], against: "bg.raised", min: "text" },
    "fg.success": { ref: ["success", 300], against: "bg.raised", min: "text" },
    "fg.warning": { ref: ["warning", 300], against: "bg.raised", min: "text" },
    "fg.info": { ref: ["info", 300], against: "bg.raised", min: "text" },
    // Status dots carry two colours: the tone's mark and a 1px ring two steps darker, in both modes.
    "border.mark-neutral": { shift: "fg.subtle", by: 2 },
    "border.mark-accent": { shift: "fg.accent", by: 2 },
    "border.mark-danger": { shift: "fg.danger", by: 2 },
    "border.mark-success": { shift: "fg.success", by: 2 },
    "border.mark-warning": { shift: "fg.warning", by: 2 },
    "border.mark-info": { shift: "fg.info", by: 2 },
    // Faint tinted fills for badges and similar: walked so the tone's text keeps the text minimum on them.
    "bg.accent-subtle": { ref: ["accent", 700], against: "fg.accent", min: "text", fallback: ["neutral", 950] },
    "bg.danger-subtle": { ref: ["danger", 700], against: "fg.danger", min: "text", fallback: ["neutral", 950] },
    "bg.success-subtle": { ref: ["success", 700], against: "fg.success", min: "text", fallback: ["neutral", 950] },
    "bg.warning-subtle": { ref: ["warning", 700], against: "fg.warning", min: "text", fallback: ["neutral", 950] },
    "bg.info-subtle": { ref: ["info", 700], against: "fg.info", min: "text", fallback: ["neutral", 950] },
    "border.default": { ref: ["neutral", 800] },
    "border.pattern": { ref: ["neutral", 800] },
    "border.strong": { ref: ["neutral", 500], against: "bg.surface", min: "ui" },
    "border.control": { ref: ["neutral", 600], against: "bg.surface", min: "ui" },
    "border.control-hover": { ref: ["neutral", 400], against: "bg.surface", min: "ui" },
    "border.focus": { ref: ["accent", 200], against: "bg.surface", min: "ui" },
    "border.danger": { ref: ["danger", 400], against: "bg.surface", min: "ui" },
    "border.accent": { ref: ["accent", 400], against: "bg.surface", min: "ui" },
    "overlay.scrim": { alpha: 0.4 },
  },
}

/**
 * Role changes behind the macro choices in ThemeParams.color. Each replaces a role from ROLES in place,
 * so order (and therefore what a rule may refer to) is unchanged.
 */
export const ROLE_PATCHES = {
  /** Accent on the grey scale: mid-grey at rest, each state a step darker, near-black on focus. */
  neutralAccent: {
    light: {
      "bg.accent": { ref: ["accent", 600], carriesText: true },
      "border.focus": { ref: ["accent", 900], against: "bg.surface", min: "ui" },
      "border.accent": { ref: ["accent", 600], against: "bg.surface", min: "ui" },
    },
    dark: {
      "bg.accent": { ref: ["accent", 300], carriesText: true },
      "border.focus": { ref: ["accent", 100], against: "bg.surface", min: "ui" },
      "border.accent": { ref: ["accent", 300], against: "bg.surface", min: "ui" },
    },
  },
  softText: {
    light: { "fg.default": { ref: ["neutral", 800], against: "bg.canvas", min: "text" } },
    dark: { "fg.default": { ref: ["neutral", 200], against: "bg.raised", min: "text" } },
  },
  /**
   * A hairline at rest, for themes whose fields carry a fill (bg.field): the fill and the label identify the control,
   * so its idle edge drops below 3:1. Hover and focus still reach 3:1; focus is one step past hover, not near-black.
   */
  softStrokes: {
    light: {
      "border.control": { ref: ["neutral", 300] },
      "border.control-hover": { ref: ["neutral", 450], against: "bg.surface", min: "ui" },
      // Focus steps up from hover rather than jumping to near-black, so a focused field stays lighter than the solid primary.
      "border.focus": { ref: ["accent", 500], against: "bg.surface", min: "ui" },
    },
    dark: {
      "border.control": { ref: ["neutral", 700] },
      "border.control-hover": { ref: ["neutral", 500], against: "bg.surface", min: "ui" },
      "border.focus": { ref: ["accent", 400], against: "bg.surface", min: "ui" },
    },
  },
  strongStrokes: {
    light: {
      "border.control": { ref: ["neutral", 600], against: "bg.surface", min: "ui" },
      "border.control-hover": { ref: ["neutral", 800], against: "bg.surface", min: "ui" },
    },
    dark: {
      "border.control": { ref: ["neutral", 400], against: "bg.surface", min: "ui" },
      "border.control-hover": { ref: ["neutral", 200], against: "bg.surface", min: "ui" },
    },
  },
  graphicStrokes: {
    light: {
      "border.default": { ref: ["neutral", 900], against: "bg.surface", min: "ui" },
      "border.control": { ref: ["neutral", 900], against: "bg.surface", min: "ui" },
      "border.control-hover": { ref: ["neutral", 950], against: "bg.surface", min: "ui" },
    },
    dark: {
      "border.default": { ref: ["neutral", 100], against: "bg.surface", min: "ui" },
      "border.control": { ref: ["neutral", 100], against: "bg.surface", min: "ui" },
      "border.control-hover": { ref: ["neutral", 0], against: "bg.surface", min: "ui" },
    },
  },
} satisfies Record<string, Record<Mode, Record<string, RoleRule>>>
