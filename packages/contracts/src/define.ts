/**
 * The DNA contract format.
 *
 * A contract is the single authored description of a component. It is
 * platform-neutral: every renderer (web, native, spec) implements it, and
 * every other artefact (prop types, JSON Schema, manifest, docs, lint config,
 * MCP answers, conformance tests) is generated from it.
 */
import { z } from "zod"
import type { Ghost } from "./ghost.ts"

/**
 * DNA's layers, from chemistry to biology. Tokens are the elements; DNA is the
 * code that turns them into living things.
 * - atom: one indivisible piece, built only from tokens (Text, Icon, Stack, Badge).
 * - molecule: atoms bonded into one working control (Button, TextField, Select).
 * - compound: molecules combined into a larger behaviour (Dialog, Menu, Tabs, Toast).
 * - organism: a whole region or screen that lives on its own (a settings page, a sign-in screen).
 * - ecosystem: organisms living together as a product: its screens, flows and theme.
 */
export const LAYERS = ["atom", "molecule", "compound", "organism", "ecosystem"] as const
export type Layer = (typeof LAYERS)[number]

/** Layer order. A contract may only reference contracts in its own or a lower layer. */
export const LAYER_RANK: Record<Layer, number> = { atom: 1, molecule: 2, compound: 3, organism: 4, ecosystem: 5 }

export const STATUSES = ["experimental", "stable", "deprecated"] as const
export type Status = (typeof STATUSES)[number]

export const PLATFORMS = ["web", "native"] as const
export type Platform = (typeof PLATFORMS)[number]

export type ContractId = `dna.${string}`

export interface Intent {
  /** One sentence: what the component is for. */
  purpose: string
  /** Situations where this is the right choice. */
  useWhen: string[]
  /** Situations where something else is right, and what to use instead. */
  avoidWhen: Array<{ case: string; use: ContractId | string }>
}

export interface Slot {
  description: string
  /** Contract ids accepted in the slot, "text" for a plain string, or "any" for any catalog node. */
  accepts: ContractId[] | "text" | "any"
  required?: boolean
  min?: number
  max?: number
}

export type CompositionRule =
  | {
      kind: "maxMatching"
      description: string
      slot: string
      match: { type: ContractId; prop: string; equals: unknown }
      max: number
    }
  | {
      kind: "sequence"
      description: string
      slot: string
      /** Exact ordered list of child contract ids. */
      types: ContractId[]
    }

/**
 * A placement rule: when a node's props match, it must sit inside a component
 * that encloses its content. Used for things that only read correctly inside a
 * box, such as a boxless icon button.
 */
export interface PlacementRule {
  kind: "enclosed"
  description: string
  when: Record<string, unknown>
}

export interface A11y {
  /** ARIA role the rendered element exposes (native renderers map it to accessibilityRole). */
  role?: string
  accessibleName: "required" | "optional" | "none"
  keyboard?: Record<string, string>
  notes?: string[]
}

export interface Event {
  description: string
  /** JSON description of the payload passed to the handler, if any. */
  payload?: string
}

export interface Example<P extends z.ZodObject> {
  name: string
  description?: string
  props: z.input<P>
  slots?: Record<string, ExampleNode[] | string>
}

export interface ExampleNode {
  type: string
  props?: Record<string, unknown>
  slots?: Record<string, ExampleNode[] | string>
}

export interface Deprecation {
  reason: string
  replacedBy?: ContractId
  removalVersion: string
}

export interface ContractInput<P extends z.ZodObject> {
  id: ContractId
  /** Component name as exported by renderers and used in specs. */
  name: string
  layer: Layer
  status: Status
  since: string
  platforms: Platform[]
  intent: Intent
  /** Serializable props only. Functions are declared as events. */
  props: P
  events?: Record<string, Event>
  slots?: Record<string, Slot>
  composition?: CompositionRule[]
  /** True when the component draws a visible box around its content, such as a card or a dialog. */
  encloses?: boolean
  /** Rules about where this component may sit, checked against its ancestors. */
  placement?: PlacementRule[]
  /** The loading shape, from tokens. Every component has one, so any screen can render as a loading state. */
  ghost: (props: z.output<P>) => Ghost
  a11y: A11y
  /** Every example is validated against `props` at build time and rendered by every renderer's conformance suite. */
  examples: Example<P>[]
  deprecated?: Deprecation
}

export interface Contract<P extends z.ZodObject = z.ZodObject> extends ContractInput<P> {
  readonly kind: "dna.contract"
}

/** Serializable prop type of a contract. */
export type PropsOf<C> = C extends Contract<infer P> ? z.output<P> : never
/** Prop type as authored (defaults optional). */
export type InputPropsOf<C> = C extends Contract<infer P> ? z.input<P> : never

const SEMVER = /^\d+\.\d+\.\d+$/

export function defineContract<P extends z.ZodObject>(input: ContractInput<P>): Contract<P> {
  if (!/^dna\.[a-z][a-z0-9-]*$/.test(input.id)) throw new Error(`Invalid contract id "${input.id}"`)
  if (!/^[A-Z][A-Za-z0-9]*$/.test(input.name)) throw new Error(`${input.id}: name must be PascalCase`)
  if (!SEMVER.test(input.since)) throw new Error(`${input.id}: since must be semver`)
  if (input.platforms.length === 0) throw new Error(`${input.id}: at least one platform is required`)
  if (input.status === "deprecated" && !input.deprecated) throw new Error(`${input.id}: deprecated contracts need a deprecation record`)
  if (input.intent.useWhen.length === 0) throw new Error(`${input.id}: intent.useWhen must not be empty`)
  if (input.examples.length === 0) throw new Error(`${input.id}: at least one example is required`)
  for (const ex of input.examples) {
    const parsed = input.props.safeParse(ex.props)
    if (!parsed.success) {
      throw new Error(`${input.id}: example "${ex.name}" does not satisfy props: ${z.prettifyError(parsed.error)}`)
    }
  }
  for (const ex of input.examples) input.ghost(input.props.parse(ex.props))
  for (const rule of input.composition ?? []) {
    if (!input.slots?.[rule.slot]) throw new Error(`${input.id}: composition rule references unknown slot "${rule.slot}"`)
  }
  return Object.freeze({ ...input, kind: "dna.contract" as const })
}

/**
 * Validates a component's props against its contract and applies the
 * contract's defaults. Every renderer calls this, so web and native accept and
 * reject exactly the same props. Keys the schema does not know (children,
 * event handlers) are dropped from the result; renderers read those directly.
 */
export function parseProps<P extends z.ZodObject>(contract: Contract<P>, props: unknown): z.output<P> {
  const result = contract.props.safeParse(props)
  if (!result.success) throw new Error(`<${contract.name}> ${z.prettifyError(result.error)}`)
  return result.data
}
