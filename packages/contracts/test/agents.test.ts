import { describe, expect, it } from "vitest"
import { agentCatalog, catalog, ISSUE_CODES, llmsTxt } from "../src/index.ts"

describe("agent catalog", () => {
  const data = agentCatalog()

  it("describes every contract, with props as JSON Schema", () => {
    expect(data.components.map((c) => c.name).sort()).toEqual(Object.keys(catalog).sort())
    for (const c of data.components) expect(c.props).toHaveProperty("type", "object")
  })

  it("names slot children by component name, not contract id", () => {
    const dialog = data.components.find((c) => c.name === "Dialog")!
    expect(dialog.slots?.actions?.accepts).toContain("Button")
  })

  it("is plain JSON and carries the issue codes and token vocabulary", () => {
    expect(JSON.parse(JSON.stringify(data))).toEqual(data)
    expect(data.issueCodes).toEqual(ISSUE_CODES)
    expect(data.tokens.space.length).toBeGreaterThan(0)
  })

  it("lists every component in llms.txt", () => {
    const text = llmsTxt()
    for (const name of Object.keys(catalog)) expect(text).toContain(`- ${name}`)
  })
})
