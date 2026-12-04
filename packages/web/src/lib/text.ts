import type { FgColorToken, TextStyleToken } from "@dna/tokens"

export const textStyle: Record<TextStyleToken, string> = {
  "body.sm": "font-text text-body-sm",
  "body.md": "font-text text-body-md",
  "label.sm": "font-text text-label-sm",
  "label.md": "font-text text-label-md",
  "heading.sm": "font-heading text-heading-sm",
  "heading.md": "font-heading text-heading-md",
  "heading.lg": "font-heading text-heading-lg",
  "display.md": "font-heading text-display-md",
  "code.md": "font-code text-code-md",
}

export const fgColor: Record<FgColorToken, string> = {
  default: "text-fg-default", muted: "text-fg-muted", subtle: "text-fg-subtle", disabled: "text-fg-disabled",
  "on-accent": "text-fg-on-accent", "on-danger": "text-fg-on-danger", "on-success": "text-fg-on-success", accent: "text-fg-accent",
  danger: "text-fg-danger", success: "text-fg-success", warning: "text-fg-warning", info: "text-fg-info",
}
