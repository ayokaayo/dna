import { AiMarkContract, type InputPropsOf } from "@dna/contracts"
import { parseProps } from "../lib/contract.ts"
import { ICONS } from "./Icon.tsx"

export type AiMarkProps = InputPropsOf<typeof AiMarkContract>

/** The sparkle that says "made by AI". With its label it sits on the neutral fill, like a badge; alone it is just the glyph. */
export function AiMark(props: AiMarkProps) {
  const p = parseProps(AiMarkContract, props)
  const Sparkle = ICONS.sparkle
  const glyph = p.size === "md" ? "size-icon-md" : "size-icon-sm"
  return (
    <span
      role="img"
      aria-label={p.label}
      className={`inline-flex items-center gap-2xs shrink-0 whitespace-nowrap text-fg-default ${p.size === "md" ? "font-text text-label-md" : "font-text text-label-sm"} ${p.hideLabel ? "" : "px-xs py-3xs rounded-sm bg-bg-neutral"}`}
      data-dna="AiMark"
    >
      <Sparkle aria-hidden className={`${glyph} shrink-0`} size="1em" />
      {!p.hideLabel && <span aria-hidden>{p.label}</span>}
    </span>
  )
}
