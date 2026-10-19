import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js"
import { existsSync, mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { beforeAll, describe, expect, it } from "vitest"
import { chromiumPath } from "@dna/preview"
import harbor from "../../../examples/themes/harbor.theme.json" with { type: "json" }
import { createServer } from "../src/server.ts"

let client: Client
beforeAll(async () => {
  const [a, b] = InMemoryTransport.createLinkedPair()
  await createServer().connect(a)
  client = new Client({ name: "test", version: "0" })
  await client.connect(b)
})

type Content = Array<{ type: string; text?: string; data?: string }>
async function call(name: string, args: Record<string, unknown> = {}) {
  const r = await client.callTool({ name, arguments: args })
  const content = r.content as Content
  const text = content.find((c) => c.type === "text")?.text ?? ""
  return { isError: r.isError === true, content, text, data: text.startsWith("{") || text.startsWith("[") ? JSON.parse(text) : undefined }
}

const card = { version: 1, root: { type: "Card", props: { title: "Hello" }, slots: { default: [{ type: "Text", slots: { default: "Hi" } }] } } }

describe("dna MCP server", () => {
  it("tells the agent how to work, and offers every step as a tool", async () => {
    expect(client.getInstructions()).toMatch(/validate_screen/)
    const { tools } = await client.listTools()
    expect(tools.map((t) => t.name).sort()).toEqual(
      ["check_theme", "export_theme", "get_component", "get_theme_schema", "get_tokens", "list_components", "render_screen", "validate_screen"].sort(),
    )
  })

  it("lists components and gives one's contract, or suggests the name meant", async () => {
    const list = await call("list_components")
    expect(list.data.some((c: { name: string }) => c.name === "Button")).toBe(true)
    expect((await call("get_component", { name: "Button" })).data.props).toBeDefined()
    const miss = await call("get_component", { name: "Buton" })
    expect(miss.isError).toBe(true)
    expect(miss.text).toContain('Did you mean "Button"?')
  })

  it("validates a spec passed as an object or a JSON string", async () => {
    expect((await call("validate_screen", { spec: card })).data.valid).toBe(true)
    const bad = await call("validate_screen", { spec: JSON.stringify({ version: 1, root: { type: "Crad" } }) })
    expect(bad.data.issues[0]).toMatchObject({ code: "unknown-component", suggestion: "Card" })
  })

  it("checks a theme and returns its contrast proof, or its issues by path", async () => {
    const ok = await call("check_theme", { theme: harbor })
    expect(ok.data).toMatchObject({ valid: true, name: "harbor" })
    expect(ok.data.contrast.checks).toBeGreaterThan(20)
    const bad = await call("check_theme", { theme: { ...harbor, name: "Harbor" } })
    expect(bad.data.issues[0].path).toBe("$.name")
    expect((await call("get_theme_schema")).data.properties.color).toBeDefined()
  })

  it("exports a theme to a folder", async () => {
    const dir = mkdtempSync(join(tmpdir(), "dna-mcp-"))
    const r = await call("export_theme", { theme: harbor, dir })
    expect(r.data.written).toHaveLength(7)
    expect(existsSync(join(dir, "theme.css"))).toBe(true)
    expect((await call("export_theme", { theme: harbor, dir: "relative" })).isError).toBe(true)
  })

  it.skipIf(!chromiumPath())("renders a screen in a theme as a PNG", { timeout: 120_000 }, async () => {
    const r = await call("render_screen", { spec: card, theme: harbor, mode: "dark", show: "web", width: 800 })
    const image = r.content.find((c) => c.type === "image")!
    expect(Buffer.from(image.data!, "base64").subarray(1, 4).toString()).toBe("PNG")
    expect(r.text).toBe("Rendered.")
  })
})
