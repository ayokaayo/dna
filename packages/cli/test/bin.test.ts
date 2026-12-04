import { spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

const bin = fileURLToPath(new URL("../src/bin.ts", import.meta.url))
const harbor = fileURLToPath(new URL("../../../examples/themes/harbor.theme.json", import.meta.url))
const dna = (...args: string[]) => {
  const r = spawnSync(process.execPath, [bin, ...args], { encoding: "utf8" })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const temp = () => mkdtempSync(join(tmpdir(), "dna-cli-"))

describe("dna validate", () => {
  it("reports issues as JSON and exits 1", () => {
    const file = join(temp(), "screen.json")
    writeFileSync(file, JSON.stringify({ version: 1, root: { type: "Crad" } }))
    const { code, out } = dna("validate", file, "--json")
    expect(code).toBe(1)
    const report = JSON.parse(out) as { valid: boolean; files: Array<{ issues: Array<{ code: string; suggestion?: string }> }> }
    expect(report.valid).toBe(false)
    expect(report.files[0]!.issues[0]).toMatchObject({ code: "unknown-component", suggestion: "Card" })
  })
})

describe("dna theme", () => {
  it("checks a theme and says what it proved", () => {
    const { code, out } = dna("theme", "check", harbor)
    expect(code).toBe(0)
    expect(out).toMatch(/theme "harbor", \d+ contrast checks passed in light and dark/)
  })

  it("names a bad theme's issues by path and exits 1", () => {
    const file = join(temp(), "bad.theme.json")
    writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(harbor, "utf8")), name: "Bad" }))
    const { code, out } = dna("theme", "check", file, "--json")
    expect(code).toBe(1)
    expect(JSON.parse(out)).toMatchObject({ valid: false, issues: [{ path: "$.name" }] })
  })

  it("exports CSS, DTCG tokens, a native theme and the contrast report", () => {
    const out = join(temp(), "harbor")
    expect(dna("theme", "export", harbor, "--out", out).code).toBe(0)
    for (const f of ["harbor.theme.json", "theme.css", "tokens/shared.tokens.json", "tokens/color.light.tokens.json", "tokens/color.dark.tokens.json", "native.json", "contrast.json"]) {
      expect(existsSync(join(out, f)), f).toBe(true)
    }
    expect(readFileSync(join(out, "theme.css"), "utf8")).toContain('[data-dna-theme="harbor"]')
    const native = JSON.parse(readFileSync(join(out, "native.json"), "utf8")) as { iconWeight: string; color: { dark: { bg: Record<string, string> } } }
    expect(native.iconWeight).toBe("duotone")
    expect(native.color.dark.bg.canvas).toBeTypeOf("string")
  })

  it("prints the parameters as JSON Schema", () => {
    const { code, out } = dna("theme", "schema")
    expect(code).toBe(0)
    expect(JSON.parse(out)).toMatchObject({ type: "object", required: expect.arrayContaining(["name", "color", "type"]) })
  })
})

describe("dna catalog", () => {
  it("writes the theme schema beside the catalog", () => {
    const out = temp()
    expect(dna("catalog", "--out", out).code).toBe(0)
    for (const f of ["catalog.json", "llms.txt", "theme.schema.json", "components/Button.json"]) expect(existsSync(join(out, f)), f).toBe(true)
  })
})
