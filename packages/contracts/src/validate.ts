/**
 * Screen spec validator. Checks a JSON spec against the catalog: every node
 * names a component, its props satisfy the contract, slots accept what they
 * hold within their limits, and composition rules hold. Returns every issue
 * with a JSON path and a stable code, so an agent can fix them all in one pass
 * by rule instead of parsing the message.
 */
import { z } from "zod"
import type { Contract, ExampleNode } from "./define.ts"
import { catalog } from "./catalog.ts"

/**
 * What went wrong, as a stable machine code. Codes never change meaning; new
 * checks add new codes. The message is for people and may be reworded.
 */
export const ISSUE_CODES = [
  "invalid-spec",
  "unsupported-version",
  "missing-root",
  "invalid-node",
  "unknown-component",
  "deprecated",
  "invalid-prop",
  "unknown-prop",
  "placement",
  "unknown-slot",
  "missing-slot",
  "slot-takes-text",
  "slot-takes-nodes",
  "slot-too-few",
  "slot-too-many",
  "slot-type",
  "composition",
] as const
export type IssueCode = (typeof ISSUE_CODES)[number]

export interface SpecIssue {
  /** Stable machine code, e.g. "unknown-prop". */
  code: IssueCode
  /** JSON path to the offending node or prop, e.g. $.root.slots.default[1].props.variant */
  path: string
  message: string
  /** What would be accepted here, when the check knows: allowed values, components or slots. */
  expected?: string[]
  /** The closest accepted name to a misspelt one. */
  suggestion?: string
}

export interface ScreenSpec {
  version: 1
  title?: string
  root: ExampleNode
}

/** Edit distance, for "did you mean". Small inputs only. */
function distance(a: string, b: string): number {
  // Optimal string alignment: insertions, deletions, substitutions and swapped neighbours each cost one,
  // so "Crad" is one edit from "Card", not two.
  let before = Array.from({ length: b.length + 1 }, () => 0)
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      let d = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, before[j - 2]! + 1)
      row.push(d)
    }
    ;[before, prev] = [prev, row]
  }
  return prev[b.length]!
}

/** The closest candidate to a misspelt name, if one is close enough to be a likely typo. */
export function closest(name: string, candidates: readonly string[]): string | undefined {
  const lower = name.toLowerCase()
  let best: string | undefined
  let bestScore = Infinity
  for (const c of candidates) {
    const score = distance(lower, c.toLowerCase())
    if (score < bestScore) [best, bestScore] = [c, score]
  }
  return best !== undefined && bestScore <= Math.max(2, Math.floor(name.length / 3)) ? best : undefined
}

const withSuggestion = (issue: SpecIssue, name: string, candidates: readonly string[]): SpecIssue => {
  const suggestion = closest(name, candidates)
  return suggestion ? { ...issue, message: `${issue.message}. Did you mean "${suggestion}"?`, suggestion } : issue
}

const byId = new Map(Object.values(catalog).map((c) => [c.id as string, c as Contract]))

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)

/** What a wrong value is, in the words of the message: "an object", "a number", "null". */
function describe(v: unknown): string {
  if (v === null) return "null"
  if (Array.isArray(v)) return "a list"
  const t = typeof v
  return t === "object" ? "an object" : `${/^[aeiou]/.test(t) ? "an" : "a"} ${t}`
}

export function validateScreen(spec: unknown): SpecIssue[] {
  if (typeof spec !== "object" || spec === null) return [{ code: "invalid-spec", path: "$", message: "A screen spec must be an object" }]
  const s = spec as Partial<ScreenSpec>
  const issues: SpecIssue[] = []
  if (s.version !== 1) issues.push({ code: "unsupported-version", path: "$.version", message: "version must be 1", expected: ["1"] })
  if (!s.root) issues.push({ code: "missing-root", path: "$.root", message: "root node is missing" })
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
    issues.push({ code: "invalid-node", path, message: 'A node must be an object with a "type"' })
    return
  }
  const n = node as ExampleNode
  const contract = (catalog as Record<string, Contract>)[n.type]
  if (!contract) {
    const known = Object.keys(catalog)
    issues.push(withSuggestion({ code: "unknown-component", path: `${path}.type`, message: `Unknown component "${n.type}"`, expected: known }, n.type, known))
    return
  }
  if (contract.status === "deprecated") {
    const d = contract.deprecated!
    const replacement = d.replacedBy && byId.get(d.replacedBy)?.name
    issues.push({ code: "deprecated", path: `${path}.type`, message: `${n.type} is deprecated: ${d.reason}${d.replacedBy ? ` Use ${d.replacedBy}.` : ""}`, ...(replacement && { suggestion: replacement }) })
  }

  const parsed = contract.props.safeParse(n.props ?? {})
  if (!parsed.success) {
    for (const i of parsed.error.issues) {
      const values = i.code === "invalid_value" ? i.values.map(String) : undefined
      issues.push({ code: "invalid-prop", path: [`${path}.props`, ...i.path.map(String)].join("."), message: i.message, ...(values && { expected: values }) })
    }
  }
  for (const message of placementIssues(contract, n.props ?? {}, enclosed)) issues.push({ code: "placement", path, message })
  const inside = enclosed || contract.encloses === true

  const propNames = Object.keys(contract.props.shape)
  // A props value that is not an object was already reported by the contract's schema above.
  for (const key of isRecord(n.props) ? Object.keys(n.props) : []) {
    if (!propNames.includes(key)) {
      issues.push(withSuggestion({ code: "unknown-prop", path: `${path}.props.${key}`, message: `${n.type} has no prop "${key}"`, expected: propNames }, key, propNames))
    }
  }

  const slots = contract.slots ?? {}
  if (n.slots !== undefined && !isRecord(n.slots)) {
    issues.push({ code: "invalid-node", path: `${path}.slots`, message: `slots must be an object of slot name to text or a list of nodes, not ${describe(n.slots)}` })
    return
  }
  for (const name of Object.keys(n.slots ?? {})) {
    if (!slots[name]) {
      const slotNames = Object.keys(slots)
      issues.push(withSuggestion({ code: "unknown-slot", path: `${path}.slots.${name}`, message: `${n.type} has no slot "${name}"`, expected: slotNames }, name, slotNames))
    }
  }
  for (const [name, slot] of Object.entries(slots)) {
    const value = n.slots?.[name]
    const at = `${path}.slots.${name}`
    if (value === undefined) {
      if (slot.required) issues.push({ code: "missing-slot", path: at, message: `${n.type} requires the "${name}" slot` })
      continue
    }
    if (slot.accepts === "text") {
      if (typeof value !== "string") issues.push({ code: "slot-takes-text", path: at, message: `The "${name}" slot takes text, not nodes` })
      continue
    }
    if (typeof value === "string") {
      issues.push({ code: "slot-takes-nodes", path: at, message: `The "${name}" slot takes components, not text` })
      continue
    }
    if (!Array.isArray(value)) {
      issues.push({ code: "slot-takes-nodes", path: at, message: `The "${name}" slot takes a list of components, not ${describe(value)}` })
      continue
    }
    if (slot.min !== undefined && value.length < slot.min) issues.push({ code: "slot-too-few", path: at, message: `needs at least ${slot.min} item(s), has ${value.length}` })
    if (slot.max !== undefined && value.length > slot.max) issues.push({ code: "slot-too-many", path: at, message: `takes at most ${slot.max} item(s), has ${value.length}` })
    const accepts = slot.accepts
    value.forEach((child, i) => {
      const childPath = `${at}[${i}]`
      validateNode(child, childPath, issues, inside)
      const childContract = (catalog as Record<string, Contract>)[child?.type]
      if (accepts !== "any" && childContract && !accepts.includes(childContract.id)) {
        const allowed = accepts.map((id) => byId.get(id)?.name ?? id)
        issues.push({ code: "slot-type", path: `${childPath}.type`, message: `The "${name}" slot of ${n.type} accepts ${allowed.join(", ")}, not ${child.type}`, expected: allowed })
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
      if (count > rule.max) issues.push({ code: "composition", path: at, message: `${rule.description} (found ${count})` })
    } else {
      const expected = rule.types.map((id) => byId.get(id)?.name)
      if (value.length !== expected.length || value.some((c, i) => c.type !== expected[i])) {
        issues.push({ code: "composition", path: at, message: `${rule.description}: expected ${expected.join(", ")}`, expected: expected.filter((e): e is string => !!e) })
      }
    }
  }
}

/** JSON Schema for one component's props, for agents and editors. */
export const propsJsonSchema = (contract: Contract) => z.toJSONSchema(contract.props, { io: "input", unrepresentable: "any" })
