import { describe, expect, it } from "vitest"
import { z } from "zod"
import { catalog, defineContract, initialsOf, LAYER_RANK, type Contract, type Ghost } from "../src/index.ts"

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
        const text = typeof ex.slots?.default === "string" ? ex.slots.default : undefined
        const g = c.ghost(c.props.parse(ex.props), text === undefined ? {} : { text })
        if (g.kind === "row" || g.kind === "column") expect(leafSizes(g), `${c.name} ${ex.name}`).toBeGreaterThan(0)
        expect(["text", "box", "row", "column", "frame", "slot", "none"]).toContain(g.kind)
      }
    }
  })

  it("rejects an example that breaks its own props", () => {
    expect(() =>
      defineContract({
        id: "dna.bad",
        name: "Bad",
        layer: "primitive",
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
    expect(initialsOf("Ana Costa")).toBe("AC")
    expect(initialsOf("Northwind Design Team")).toBe("NT")
    expect(initialsOf("miguel")).toBe("M")
    expect(initialsOf("  ana   costa ")).toBe("AC")
  })
})
