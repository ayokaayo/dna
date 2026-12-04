import { describe, expect, it } from "vitest"
import { z } from "zod"
import { catalog, defineContract, initialsOf, LAYER_RANK, WEB_ONLY, type Contract, type Ghost } from "../src/index.ts"

describe("catalog", () => {
  it("loads every contract with unique ids and names matching their keys", () => {
    const ids = Object.values(catalog).map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const [key, c] of Object.entries(catalog)) expect(c.name).toBe(key)
  })

  it("only lets slots accept contracts from the same or a lower layer", () => {
    const byId = new Map(Object.values(catalog).map((c) => [c.id, c]))
    for (const c of Object.values(catalog)) {
      for (const slot of Object.values(c.slots ?? {})) {
        if (!Array.isArray(slot.accepts)) continue
        for (const id of slot.accepts) {
          const target = byId.get(id)
          expect(target, `${c.id} accepts unknown ${id}`).toBeDefined()
          expect(LAYER_RANK[target!.layer]).toBeLessThanOrEqual(LAYER_RANK[c.layer])
        }
      }
    }
  })

  it("gives every contract a loading ghost built from tokens, for every example", () => {
    const leafSizes = (g: Ghost): number => ("children" in g ? g.children.reduce((n, c) => n + leafSizes(c), 0) : g.kind === "text" || g.kind === "box" ? 1 : 0)
    for (const c of Object.values(catalog) as Contract[]) {
      for (const ex of c.examples) {
        const g = c.ghost(c.props.parse(ex.props))
        if (g.kind === "row" || g.kind === "column") expect(leafSizes(g), `${c.name} ${ex.name}`).toBeGreaterThan(0)
        expect(["text", "box", "row", "column", "frame", "slot", "none"]).toContain(g.kind)
      }
    }
  })

  it("draws ghosts at generic sizes: changing any text in an example never changes its ghost", () => {
    type Path = Array<string | number>
    const strings = (v: unknown, at: Path = []): Path[] =>
      typeof v === "string" ? [at] : v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => strings(x, [...at, Array.isArray(v) ? Number(k) : k])) : []
    const setAt = (v: unknown, at: Path, value: string): unknown => {
      if (at.length === 0) return value
      const [head, ...rest] = at
      const copy = (Array.isArray(v) ? [...v] : { ...(v as object) }) as Record<string | number, unknown>
      copy[head!] = setAt(copy[head!], rest, value)
      return copy
    }
    let checked = 0
    for (const c of Object.values(catalog) as Contract[]) {
      for (const ex of c.examples) {
        const base = JSON.stringify(c.ghost(c.props.parse(ex.props)))
        for (const path of strings(ex.props)) {
          const original = path.reduce<unknown>((v, k) => (v as Record<string | number, unknown>)[k], ex.props) as string
          for (const changed of [original.slice(0, 1), `${original} and a few more words`]) {
            // Enum values, ids and other constrained strings fail to parse when changed; only free text gets through.
            const parsed = c.props.safeParse(setAt(ex.props, path, changed))
            if (!parsed.success) continue
            checked++
            expect(JSON.stringify(c.ghost(parsed.data)), `${c.name} "${ex.name}" ${path.join(".")}`).toBe(base)
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(50)
    // Every string in every example is changed twice and re-parsed; the full-month roster alone has about 2,000.
  }, 30_000)

  it("rejects an example that breaks its own props", () => {
    expect(() =>
      defineContract({
        id: "dna.bad",
        name: "Bad",
        layer: "atom",
        ghost: () => ({ kind: "none" }),
        status: "experimental",
        since: "0.1.0",
        platforms: ["web"],
        intent: { purpose: "x", useWhen: ["x"], avoidWhen: [] },
        props: z.object({ size: z.enum(["sm", "md"]) }),
        a11y: { accessibleName: "none" },
        examples: [{ name: "broken", props: { size: "xl" as "sm" } }],
      }),
    ).toThrow(/does not satisfy props/)
  })

  it("enforces the Button accessible-content rule", () => {
    expect(catalog.Button.props.safeParse({ label: "Go", hideLabel: true }).success).toBe(false)
    expect(catalog.Button.props.safeParse({ label: "Go", hideLabel: true, iconStart: "plus" }).success).toBe(true)
    // Tertiary icon-only is valid props; where it may sit is a placement rule, checked by validateScreen.
    expect(catalog.Button.props.safeParse({ label: "Go", hideLabel: true, iconStart: "plus", variant: "tertiary" }).success).toBe(true)
  })

  it("rejects non-token values in style props", () => {
    expect(catalog.Stack.props.safeParse({ gap: "13px" }).success).toBe(false)
    expect(catalog.Surface.props.safeParse({ background: "danger" }).success).toBe(false)
  })
})

describe("initialsOf", () => {
  it("takes the first letters of the first and last words", () => {
    expect(initialsOf("Vinna Garciano")).toBe("VG")
    expect(initialsOf("kaayo Design Team")).toBe("KT")
    expect(initialsOf("miguel")).toBe("M")
    expect(initialsOf("  vinna   garciano ")).toBe("VG")
  })
})

describe("WEB_ONLY", () => {
  it("lists exactly the contracts without a native renderer", () => {
    const webOnly = Object.values(catalog).filter((c) => !c.platforms.includes("native")).map((c) => c.name).sort()
    expect([...WEB_ONLY].sort()).toEqual(webOnly)
  })
})
