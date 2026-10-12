import { z } from "zod"
import { defineContract } from "../define.ts"

/** Named keys and how they are drawn. Any other key is drawn as written, such as K or F2. */
export const KEY_GLYPHS = {
  cmd: { glyph: "⌘", spoken: "Command" },
  ctrl: { glyph: "Ctrl", spoken: "Control" },
  alt: { glyph: "Alt", spoken: "Alt" },
  option: { glyph: "⌥", spoken: "Option" },
  shift: { glyph: "⇧", spoken: "Shift" },
  enter: { glyph: "↵", spoken: "Enter" },
  esc: { glyph: "Esc", spoken: "Escape" },
  tab: { glyph: "Tab", spoken: "Tab" },
  space: { glyph: "Space", spoken: "Space" },
  backspace: { glyph: "⌫", spoken: "Backspace" },
  up: { glyph: "↑", spoken: "Up arrow" },
  down: { glyph: "↓", spoken: "Down arrow" },
  left: { glyph: "←", spoken: "Left arrow" },
  right: { glyph: "→", spoken: "Right arrow" },
} as const

export const keyGlyph = (key: string) => (key in KEY_GLYPHS ? KEY_GLYPHS[key as keyof typeof KEY_GLYPHS].glyph : key)
export const keySpoken = (key: string) => (key in KEY_GLYPHS ? KEY_GLYPHS[key as keyof typeof KEY_GLYPHS].spoken : key)

export const KbdContract = defineContract({
  id: "dna.kbd",
  name: "Kbd",
  layer: "primitive",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "A keyboard shortcut, one keycap per key, such as ⌘ K. Screen readers hear the keys spelled out (Command K).",
    useWhen: ["a shortcut beside a menu item or button", "documenting keys in help text"],
    avoidWhen: [{ case: "code or a value the user types", use: "dna.text with style code.md" }],
  },
  props: z.object({
    keys: z
      .array(z.string().min(1).max(12))
      .min(1)
      .max(4)
      .describe(`Keys pressed together, in order. Named keys draw as symbols: ${Object.keys(KEY_GLYPHS).join(", ")}. Anything else draws as written`),
  }),
  ghost: (p) => ({ kind: "row", gap: "3xs", children: p.keys.map(() => ({ kind: "box", width: { icon: "lg" }, height: { icon: "lg" }, radius: "sm" })) }),
  a11y: { accessibleName: "none", notes: ["Read as the spoken key names joined by spaces, e.g. 'Command Shift P'."] },
  examples: [
    { name: "Shortcut", props: { keys: ["cmd", "K"] } },
    { name: "Three keys", props: { keys: ["cmd", "shift", "P"] } },
    { name: "Single key", props: { keys: ["esc"] } },
  ],
})
