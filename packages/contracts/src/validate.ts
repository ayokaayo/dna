/**
 * Screen spec validator. Checks a JSON spec against the catalog: every node
 * names a component, its props satisfy the contract, slots accept what they
 * hold within their limits, and composition rules hold. Returns every issue
 * with a JSON path, so an agent can fix them all in one pass.
 */
import { z } from "zod"
import type { Contract, ExampleNode } from "./define.ts"
import { catalog } from "./catalog.ts"

export interface SpecIssue {
  /** JSON path to the offending node or prop, e.g. $.root.slots.default[1].props.variant */
  path: string
  message: string
}

export interface ScreenSpec {
  version: 1
  title?: string
  root: ExampleNode
}

const byId = new Map(Object.values(catalog).map((c) => [c.id as string, c as Contract]))

export function validateScreen(spec: unknown): SpecIssue[] {
  if (typeof spec !== "object" || spec === null) return [{ path: "$", message: "A screen spec must be an object" }]
  const s = spec as Partial<ScreenSpec>
  const issues: SpecIssue[] = []
  if (s.version !== 1) issues.push({ path: "$.version", message: "version must be 1" })
  if (!s.root) issues.push({ path: "$.root", message: "root node is missing" })
  else validateNode(s.root, "$.root", issues, false)
  return issues
}

/** Does this prop set satisfy a rule's `when`? Unset props count as their contract default. */
export function matchesWhen(contract: Contract, props: Record<string, unknown>, when: Record<string, unknown>): boolean {
  const parsed = contract.props.safeParse(props)
  const resolved = (parsed.success ? parsed.data : props) as Record<string, unknown>
  return Object.entries(when).every(([k, v]) => resolved[k] === v)
}

/** Placement messages for one node, given whether an ancestor encloses it. Renderers call this too. */
export function placementIssues(contract: Contract, props: Record<string, unknown>, enclosed: boolean): string[] {
  if (enclosed) return []
  return (contract.placement ?? [])
    .filter((rule) => rule.kind === "enclosed" && matchesWhen(contract, props, rule.when))
    .map((rule) => rule.description)
}

/** `enclosed` says whether an ancestor already draws a box around this node. */
export function validateNode(node: unknown, path: string, issues: SpecIssue[], enclosed = false): void {
  if (typeof node !== "object" || node === null || typeof (node as ExampleNode).type !== "string") {
    issues.push({ path, message: 'A node must be an object with a "type"' })
    return
  }
  const n = node as ExampleNode
  const contract = (catalog as Record<string, Contract>)[n.type]
  if (!contract) {
    issues.push({ path: `${path}.type`, message: `Unknown component "${n.type}". Known: ${Object.keys(catalog).join(", ")}` })
    return
  }
  if (contract.status === "deprecated") {
    const d = contract.deprecated!
    issues.push({ path: `${path}.type`, message: `${n.type} is deprecated: ${d.reason}${d.replacedBy ? ` Use ${d.replacedBy}.` : ""}` })
  }

  const parsed = contract.props.safeParse(n.props ?? {})
  if (!parsed.success) {
    for (const i of parsed.error.issues) {
      issues.push({ path: [`${path}.props`, ...i.path.map(String)].join("."), message: i.message })
    }
  }
  for (const message of placementIssues(contract, n.props ?? {}, enclosed)) issues.push({ path, message })
  const inside = enclosed || contract.encloses === true

  const known = new Set(Object.keys(contract.props.shape))
  for (const key of Object.keys(n.props ?? {})) {
    if (!known.has(key)) issues.push({ path: `${path}.props.${key}`, message: `${n.type} has no prop "${key}"` })
  }

  const slots = contract.slots ?? {}
  for (const name of Object.keys(n.slots ?? {})) {
    if (!slots[name]) issues.push({ path: `${path}.slots.${name}`, message: `${n.type} has no slot "${name}"` })
  }
  for (const [name, slot] of Object.entries(slots)) {
    const value = n.slots?.[name]
    const at = `${path}.slots.${name}`
    if (value === undefined) {
      if (slot.required) issues.push({ path: at, message: `${n.type} requires the "${name}" slot` })
      continue
    }
    if (slot.accepts === "text") {
      if (typeof value !== "string") issues.push({ path: at, message: `The "${name}" slot takes text, not nodes` })
      continue
    }
    if (typeof value === "string") {
      issues.push({ path: at, message: `The "${name}" slot takes components, not text` })
      continue
    }
    if (slot.min !== undefined && value.length < slot.min) issues.push({ path: at, message: `needs at least ${slot.min} item(s), has ${value.length}` })
    if (slot.max !== undefined && value.length > slot.max) issues.push({ path: at, message: `takes at most ${slot.max} item(s), has ${value.length}` })
    const accepts = slot.accepts
    value.forEach((child, i) => {
      const childPath = `${at}[${i}]`
      validateNode(child, childPath, issues, inside)
      const childContract = (catalog as Record<string, Contract>)[child?.type]
      if (accepts !== "any" && childContract && !accepts.includes(childContract.id)) {
        issues.push({ path: `${childPath}.type`, message: `The "${name}" slot of ${n.type} accepts ${accepts.map((id) => byId.get(id)?.name ?? id).join(", ")}, not ${child.type}` })
      }
    })
  }

  for (const rule of contract.composition ?? []) {
    const value = n.slots?.[rule.slot]
    if (!Array.isArray(value)) continue
    const at = `${path}.slots.${rule.slot}`
    if (rule.kind === "maxMatching") {
      const name = byId.get(rule.match.type)?.name
      const count = value.filter((c) => c.type === name && (c.props ?? {})[rule.match.prop] === rule.match.equals).length
      if (count > rule.max) issues.push({ path: at, message: `${rule.description} (found ${count})` })
    } else {
      const expected = rule.types.map((id) => byId.get(id)?.name)
      if (value.length !== expected.length || value.some((c, i) => c.type !== expected[i])) {
        issues.push({ path: at, message: `${rule.description}: expected ${expected.join(", ")}` })
      }
    }
  }
}

/** JSON Schema for one component's props, for agents and editors. */
export const propsJsonSchema = (contract: Contract) => z.toJSONSchema(contract.props, { io: "input", unrepresentable: "any" })
