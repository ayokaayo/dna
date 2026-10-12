import { StatusDotContract, type InputPropsOf } from "@dna/contracts"
import { parseProps } from "../lib/contract.ts"
import { toneMark } from "../lib/tone.ts"

export type StatusDotProps = InputPropsOf<typeof StatusDotContract>

export function StatusDot(props: StatusDotProps) {
  const p = parseProps(StatusDotContract, props)
  return (
    <span
      role="img"
      aria-label={p.label}
      className={`inline-block shrink-0 size-xs rounded-full ${toneMark[p.tone]}`}
      data-dna="StatusDot"
    />
  )
}
