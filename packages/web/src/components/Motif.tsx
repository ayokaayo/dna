import { MOTIFS, MotifContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Visual } from "../lib/visual.tsx"

export type MotifProps = InputPropsOf<typeof MotifContract>
export function Motif(props: MotifProps) {
  const p = parseProps(MotifContract, props)
  return <span data-dna="Motif" aria-hidden="true" className="inline-flex shrink-0" style={{ width: `var(--dna-size-icon-${p.size})`, height: `var(--dna-size-icon-${p.size})` }}><Visual scene={MOTIFS[p.kind]} tone={p.tone} /></span>
}
