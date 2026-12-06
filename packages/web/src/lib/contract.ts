export { parseProps } from "@dna/contracts"

/** Drops undefined values, so optional props pass cleanly under exactOptionalPropertyTypes. */
export function defined<T extends Record<string, unknown>>(obj: T): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as never
}
