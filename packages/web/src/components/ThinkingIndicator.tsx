import { ThinkingIndicatorContract, type InputPropsOf } from "@dna/contracts"
import { parseProps } from "../lib/contract.ts"

export type ThinkingIndicatorProps = InputPropsOf<typeof ThinkingIndicatorContract>

/** Three dots that pulse in turn (motion-thinking), then what the agent is doing in words. */
export function ThinkingIndicator(props: ThinkingIndicatorProps) {
  const p = parseProps(ThinkingIndicatorContract, props)
  return (
    <span role="status" aria-label={p.label} className="inline-flex items-center gap-xs font-text text-label-md text-fg-muted" data-dna="ThinkingIndicator">
      <span aria-hidden className="motion-thinking inline-flex items-center gap-3xs">
        <span className="block size-2xs rounded-full bg-fg-muted" />
        <span className="block size-2xs rounded-full bg-fg-muted" />
        <span className="block size-2xs rounded-full bg-fg-muted" />
      </span>
      <span>{p.label}</span>
    </span>
  )
}
