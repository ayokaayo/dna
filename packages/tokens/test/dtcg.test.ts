import { describe, expect, it } from "vitest"
import { flatten, resolveAll } from "../build/dtcg.ts"

const dim = (value: number) => ({ value, unit: "px" })

describe("dtcg reader", () => {
  it("inherits $type from groups and resolves aliases", () => {
    const tokens = flatten({ space: { $type: "dimension", sm: { $value: dim(8) }, gap: { $value: "{space.sm}" } } }, "t")
    const [, gap] = resolveAll(tokens, tokens)
    expect(gap).toMatchObject({ name: "space.gap", value: dim(8), aliasOf: "space.sm" })
  })

  it("rejects dangling aliases", () => {
    const tokens = flatten({ space: { $type: "dimension", gap: { $value: "{space.missing}" } } }, "t")
    expect(() => resolveAll(tokens, tokens)).toThrow(/unknown token/)
  })

  it("rejects circular aliases", () => {
    const tokens = flatten({ n: { $type: "number", a: { $value: "{n.b}" }, b: { $value: "{n.a}" } } }, "t")
    expect(() => resolveAll(tokens, tokens)).toThrow(/Circular alias/)
  })

  it("rejects values that do not match the type", () => {
    const tokens = flatten({ space: { $type: "dimension", sm: { $value: "8px" } } }, "t")
    expect(() => resolveAll(tokens, tokens)).toThrow(/Invalid dimension/)
  })

  it("rejects aliases across types", () => {
    const tokens = flatten(
      { a: { $type: "number", n: { $value: 1 } }, b: { $type: "dimension", d: { $value: "{a.n}" } } },
      "t",
    )
    expect(() => resolveAll(tokens, tokens)).toThrow()
  })

  it("rejects unsupported types and bad names", () => {
    expect(() => flatten({ x: { $type: "gradient", a: { $value: [] } } }, "t")).toThrow(/unsupported/)
    expect(() => flatten({ Space: { $type: "number", a: { $value: 1 } } }, "t")).toThrow(/invalid token/)
  })
})
