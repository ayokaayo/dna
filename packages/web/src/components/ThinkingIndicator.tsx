import { ThinkingIndicatorContract, type InputPropsOf } from "@dna/contracts"
import { createContext, use, type ComponentType, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { DnaLoadingMark } from "./BrandMark.tsx"

export type ThinkingIndicatorProps = InputPropsOf<typeof ThinkingIndicatorContract>

/** Three dots that pulse in turn (motion-thinking). Drawn only: the indicator's label carries the meaning. */
export function ThinkingDots() {
  return (
    <span aria-hidden className="motion-thinking inline-flex items-center gap-3xs">
      <span className="block size-2xs rounded-full bg-fg-muted" />
      <span className="block size-2xs rounded-full bg-fg-muted" />
      <span className="block size-2xs rounded-full bg-fg-muted" />
    </span>
  )
}

const ThinkingMarkContext = createContext<ComponentType>(DnaLoadingMark)

/**
 * Swaps the moving mark every ThinkingIndicator inside draws, for a brand or a product. The mark is drawn only
 * (aria-hidden), sits on the label's line, and should hold still under reduced motion.
 */
export function ThinkingMarkProvider({ mark, children }: { mark: ComponentType; children: ReactNode }) {
  return <ThinkingMarkContext value={mark}>{children}</ThinkingMarkContext>
}

/** A moving mark (DNA's loading loop unless a ThinkingMarkProvider swaps it), then what the agent is doing in words. */
export function ThinkingIndicator(props: ThinkingIndicatorProps) {
  const p = parseProps(ThinkingIndicatorContract, props)
  const Mark = use(ThinkingMarkContext)
  return (
    <span role="status" aria-label={p.label} className="inline-flex items-center gap-xs font-text text-label-md text-fg-muted" data-dna="ThinkingIndicator">
      <span className="inline-flex text-fg-default">
        <Mark />
      </span>
      <span>{p.label}</span>
    </span>
  )
}
