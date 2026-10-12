import type { Contract } from "@dna/contracts"
import { z } from "zod"

/**
 * Validates a component's props against its contract and applies the
 * contract's defaults. Unknown keys (children, event handlers) are ignored by
 * the schema and passed through untouched by the caller.
 */
export function useContractProps<P extends z.ZodObject>(contract: Contract<P>, props: unknown): z.output<P> {
  const result = contract.props.safeParse(props)
  if (!result.success) throw new Error(`<${contract.name}> ${z.prettifyError(result.error)}`)
  return result.data
}

/** Drops undefined values, so optional props pass cleanly under exactOptionalPropertyTypes. */
export function defined<T extends Record<string, unknown>>(obj: T): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as never
}
