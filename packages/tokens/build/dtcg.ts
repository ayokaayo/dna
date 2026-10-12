/**
 * Minimal, strict reader for the W3C Design Tokens Format (DTCG 2025.10).
 * Supports the token types DNA uses; anything else is a build error rather
 * than a silent pass-through.
 */
import { z } from "zod"

export interface FlatToken {
  name: string
  type: string
  raw: unknown
  description?: string
  deprecated?: boolean | string
  extensions?: Record<string, unknown>
  source: string
}

export interface ResolvedToken extends Omit<FlatToken, "raw"> {
  value: unknown
  /** Set when the token's value is a whole-value alias of another token. */
  aliasOf?: string
}

const NAME = /^[a-z0-9][a-z0-9-]*$/

const dimension = z.object({ value: z.number(), unit: z.enum(["px", "rem"]) }).strict()
const color = z
  .object({
    colorSpace: z.enum(["srgb", "display-p3", "oklch", "oklab"]),
    components: z.array(z.number()).length(3),
    alpha: z.number().min(0).max(1).optional(),
    hex: z.string().regex(/^#[0-9a-f]{6}$/).optional(),
  })
  .strict()
const shadowLayer = z
  .object({ color, offsetX: dimension, offsetY: dimension, blur: dimension, spread: dimension, inset: z.boolean().optional() })
  .strict()

const VALUE_SCHEMAS: Record<string, z.ZodType> = {
  color,
  dimension,
  duration: z.object({ value: z.number().nonnegative(), unit: z.enum(["ms", "s"]) }).strict(),
  cubicBezier: z.tuple([z.number().min(0).max(1), z.number(), z.number().min(0).max(1), z.number()]),
  fontFamily: z.union([z.string(), z.array(z.string()).min(1)]),
  fontWeight: z.union([z.number().int().min(1).max(1000), z.string()]),
  number: z.number(),
  shadow: z.union([shadowLayer, z.array(shadowLayer).min(1)]),
  typography: z
    .object({
      fontFamily: z.union([z.string(), z.array(z.string())]),
      fontSize: dimension,
      fontWeight: z.union([z.number(), z.string()]),
      lineHeight: z.number(),
      letterSpacing: dimension,
    })
    .strict(),
}

const ALIAS = /^\{([^{}]+)\}$/

export function flatten(tree: unknown, source: string): FlatToken[] {
  const out: FlatToken[] = []
  const walk = (node: Record<string, unknown>, path: string[], inheritedType?: string): void => {
    const type = (node.$type as string | undefined) ?? inheritedType
    if ("$value" in node) {
      if (!type) throw new Error(`${source}: token "${path.join(".")}" has no $type`)
      if (!VALUE_SCHEMAS[type]) throw new Error(`${source}: unsupported $type "${type}" on "${path.join(".")}"`)
      const token: FlatToken = { name: path.join("."), type, raw: node.$value, source }
      if (typeof node.$description === "string") token.description = node.$description
      if (node.$deprecated !== undefined) token.deprecated = node.$deprecated as boolean | string
      if (node.$extensions) token.extensions = node.$extensions as Record<string, unknown>
      out.push(token)
      return
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith("$")) continue
      if (!NAME.test(key)) throw new Error(`${source}: invalid token or group name "${key}" under "${path.join(".")}"`)
      if (typeof child !== "object" || child === null) throw new Error(`${source}: "${[...path, key].join(".")}" must be an object`)
      walk(child as Record<string, unknown>, [...path, key], type)
    }
  }
  walk(tree as Record<string, unknown>, [])
  return out
}

/** Resolves aliases (whole-value and inside composite fields) and validates every value. */
export function resolveAll(tokens: FlatToken[], scope: FlatToken[]): ResolvedToken[] {
  const byName = new Map(scope.map((t) => [t.name, t]))
  const cache = new Map<string, unknown>()

  const resolveValue = (raw: unknown, chain: string[]): unknown => {
    if (typeof raw === "string") {
      const m = ALIAS.exec(raw)
      if (m) return resolveName(m[1]!, chain)
      return raw
    }
    if (Array.isArray(raw)) return raw.map((v) => resolveValue(v, chain))
    if (raw && typeof raw === "object") {
      return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, resolveValue(v, chain)]))
    }
    return raw
  }

  const resolveName = (name: string, chain: string[]): unknown => {
    if (chain.includes(name)) throw new Error(`Circular alias: ${[...chain, name].join(" -> ")}`)
    if (cache.has(name)) return cache.get(name)
    const target = byName.get(name)
    if (!target) throw new Error(`Alias to unknown token "{${name}}" (from ${chain.at(-1) ?? "?"})`)
    const value = resolveValue(target.raw, [...chain, name])
    cache.set(name, value)
    return value
  }

  return tokens.map((t) => {
    const value = resolveName(t.name, [])
    const parsed = VALUE_SCHEMAS[t.type]!.safeParse(value)
    if (!parsed.success) {
      throw new Error(`Invalid ${t.type} value for "${t.name}" (${t.source}): ${parsed.error.issues.map((i) => i.message).join("; ")}`)
    }
    const { raw, ...rest } = t
    const resolved: ResolvedToken = { ...rest, value }
    if (typeof raw === "string") {
      const m = ALIAS.exec(raw)
      if (m) {
        const target = byName.get(m[1]!)
        if (target && target.type !== t.type) {
          throw new Error(`"${t.name}" is ${t.type} but aliases ${target.type} token "${target.name}"`)
        }
        resolved.aliasOf = m[1]!
      }
    }
    return resolved
  })
}
