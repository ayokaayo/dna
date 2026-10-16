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
  it("exports hard offset shadows to CSS and native, and still supports flat depth", () => {
    const params = { ...zero, shape: { ...zero.shape, shadowStyle: "hard", depth: 1 } }
    const checked = checkTheme(params)
    expect(checked.ok).toBe(true)
    if (!checked.ok) return
    expect(checked.theme.native.shadow.raised).toBe("4px 4px 0px 0px #000000")
    expect(checked.theme.css).toContain("--dna-shadow-raised: 4px 4px 0 0 #000000;")
    const flat = checkTheme({ ...params, shape: { ...params.shape, depth: 0 } })
    expect(flat.ok).toBe(true)
    if (flat.ok) expect(flat.theme.native.shadow.raised).toContain("0px 0px 0px 0px")
  })

  it("gives graphic themes high-contrast structural borders in both modes", () => {
    const checked = checkTheme({ ...zero, color: { ...zero.color, strokes: "graphic" } })
    expect(checked.ok).toBe(true)
    if (!checked.ok) return
    for (const mode of ["light", "dark"] as const) {
      const border = checked.theme.generated.contrast.find(c => c.mode === mode && c.role === "border.default")
      expect(border?.ratio).toBeGreaterThanOrEqual(3)
      expect(checked.theme.native.color[mode].border.default).toBe(checked.theme.native.color[mode].border.control)
    }
  })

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
