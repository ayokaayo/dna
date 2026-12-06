import { BadgeContract, type InputPropsOf } from "@dna/contracts"
import { parseProps } from "../lib/contract.ts"
import { toneFill, toneText } from "../lib/tone.ts"
import { ICONS } from "./Icon.tsx"

export type BadgeProps = InputPropsOf<typeof BadgeContract>

export function Badge(props: BadgeProps) {
  const p = parseProps(BadgeContract, props)
  // A multi-part badge sits on the neutral fill so each part's tone reads against the same ground.
  const fill = p.parts ? toneFill.neutral : toneFill[p.tone]
  const Start = p.iconStart ? ICONS[p.iconStart] : null
  return (
    <span
      className={`inline-flex items-center gap-xs shrink-0 px-xs py-3xs rounded-sm whitespace-nowrap font-text text-label-sm tabular-nums ${fill} ${toneText[p.tone]}`}
      data-dna="Badge"
    >
      {Start && <Start aria-hidden className="size-icon-sm shrink-0" size="1em" />}
      {p.parts ? p.parts.map((part, i) => <span key={i} className={toneText[part.tone]}>{part.text}</span>) : p.label}
    </span>
  )
}
