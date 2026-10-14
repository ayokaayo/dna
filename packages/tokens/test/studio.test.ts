import { describe, expect, it } from "vitest"
import { nativeThemes } from "../generated/native.ts"
import zero from "../src/themes/zero.theme.json" with { type: "json" }
import { checkTheme, compileLive, themeJsonSchema } from "../build/studio.ts"

describe("compileLive", () => {
  it("makes the same native theme as the build", () => {
    expect(compileLive(zero as never, "zero").native).toEqual(nativeThemes.zero)
  })

  it("scopes its CSS, with dark mode", () => {
    const { css } = compileLive({ ...zero, name: "mint", color: { ...zero.color, master: "#0f766e", accent: "brand" } } as never, "mint")
    expect(css).toContain('[data-dna-theme="mint"]')
    expect(css).toContain('[data-theme="dark"]')
    expect(css).toContain("--dna-color-bg-accent")
  })

  it("refuses parameters out of range", () => {
    expect(() => compileLive({ ...zero, space: { base: 50 } } as never, "x")).toThrow()
  })
})

describe("checkTheme", () => {
  it("makes the theme and reports its contrast proof", () => {
    const result = checkTheme(zero)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.contrast.checks).toBe(result.theme.generated.contrast.length)
  })

  it("names each problem by JSON path", () => {
    const result = checkTheme({ ...zero, name: "Bad", color: { ...zero.color, neutralHue: 400 } })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues.map((i) => i.path)).toEqual(["$.name", "$.color.neutralHue"])
  })

  it("describes every parameter to agents", () => {
    const schema = themeJsonSchema() as { properties: Record<string, { properties?: Record<string, { description?: string }> }> }
    expect(schema.properties.color!.properties!.master!.description).toMatch(/Master colour/)
  })
})
