import { StatusDotContract, type InputPropsOf } from "@dna/contracts"
import { parseProps } from "../lib/contract.ts"
import { toneMark, toneRing } from "../lib/tone.ts"

export type StatusDotProps = InputPropsOf<typeof StatusDotContract>

/** A dot in two colours: the tone's mark and a darker 1px ring, so it holds its edge on any fill. */
export function StatusDot(props: StatusDotProps) {
  const p = parseProps(StatusDotContract, props)
  return (
    <span
      role="img"
      aria-label={p.label}
      className={`inline-block shrink-0 size-xs rounded-full stroke ${toneMark[p.tone]} ${toneRing[p.tone]}`}
      data-dna="StatusDot"
    />
  )
}
