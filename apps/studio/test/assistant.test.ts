import { describe, expect, it } from "vitest"
import { mkdtemp, writeFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { initialWorkspace, themes } from "../src/fixtures.ts"
import { parseRequest, resolveReply } from "../src/assistant-protocol.ts"
import { localOriginAllowed } from "../server/local.ts"
import { runClaude, runApi } from "../server/providers.ts"

const request = { message: "Make it warm", history: [], workspace: initialWorkspace, revision: 0 }
const answer = { action: "answer", message: "Grounded answer", title: "", screenJson: "", themeJson: "" }

describe("assistant boundary", () => {
  it("requires bounded input and a real workspace", () => {
    expect(parseRequest(request).revision).toBe(0)
    expect(() => parseRequest({ ...request, message: "x".repeat(5000) })).toThrow()
    expect(() => parseRequest({ ...request, workspace: {} })).toThrow()
    expect(() => parseRequest({ ...request, component: "constructor" })).toThrow()
  })
  it("validates partial proposals while preserving the other half", () => {
    const proposed = resolveReply({ ...answer, action: "propose", title: "Punch", themeJson: JSON.stringify(themes.punch) }, request.workspace)
    expect(proposed.workspace?.theme.name).toBe("punch")
    expect(proposed.workspace?.screen).toEqual(initialWorkspace.screen)
    expect(() => resolveReply({ ...answer, action: "propose", screenJson: '{"root":{"type":"Invented"}}' }, request.workspace)).toThrow()
    expect(() => resolveReply({ ...answer, action: "propose" }, request.workspace)).toThrow()
  })
  it("rejects same-machine cross-origin, missing custom header and wrong ports", () => {
    const headers = { host: "127.0.0.1:4310", origin: "http://127.0.0.1:4310", "content-type": "application/json", "x-dna-studio": "workspace-v1", "sec-fetch-site": "same-origin" }
    expect(localOriginAllowed(headers, 4310)).toBe(true)
    expect(localOriginAllowed({ ...headers, origin: "http://127.0.0.1:4304" }, 4310)).toBe(false)
    expect(localOriginAllowed({ ...headers, host: "evil.example:4310", origin: "http://evil.example:4310" }, 4310)).toBe(false)
    expect(localOriginAllowed({ ...headers, "x-dna-studio": "" }, 4310)).toBe(false)
  })
})

describe("providers (no subscription calls)", () => {
  it("runs a tool-free subprocess and parses structured output", async () => {
    const dir = await mkdtemp(join(tmpdir(), "dna-provider-test-"))
    const executable = join(dir, "claude")
    await writeFile(executable, `#!/usr/bin/env node\nconst a=process.argv.slice(2); if(a[a.indexOf('--tools')+1]!=='' || !a.includes('--strict-mcp-config') || process.env.CLAUDECODE) process.exit(3); process.stdin.resume(); process.stdin.on('end',()=>console.log(${JSON.stringify(JSON.stringify({ structured_output: answer, is_error: false }))}));`, { mode: 0o700 })
    try { expect(await runClaude(request, { executable, timeoutMs: 5000 })).toEqual(answer) }
    finally { await rm(dir, { recursive: true, force: true }) }
  })
  it("terminates a slow process and rejects malformed output", async () => {
    const dir = await mkdtemp(join(tmpdir(), "dna-provider-test-"))
    const executable = join(dir, "claude")
    try {
      await writeFile(executable, '#!/usr/bin/env node\nsetInterval(()=>{},1000)', { mode: 0o700 })
      await expect(runClaude(request, { executable, timeoutMs: 80 })).rejects.toThrow(/timed out/)
      await writeFile(executable, '#!/usr/bin/env node\nconsole.log("not json")', { mode: 0o700 })
      await expect(runClaude(request, { executable, timeoutMs: 5000 })).rejects.toThrow()
    } finally { await rm(dir, { recursive: true, force: true }) }
  })
  it("uses server credentials with structured output, rejects provider failures", async () => {
    const fakeFetch = async (_url: string | URL | Request, options?: RequestInit) => {
      expect((options?.headers as Record<string,string>)["x-api-key"]).toBe("test-key")
      const body = JSON.parse(String(options?.body))
      expect(body.output_config.format.type).toBe("json_schema")
      expect(body.tools).toBeUndefined()
      return new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(answer) }] }))
    }
    expect(await runApi(request, { key: "test-key", model: "test-model", fetcher: fakeFetch })).toEqual(answer)
    await expect(runApi(request, { key: "test-key", model: "test-model", fetcher: async () => new Response("secret upstream detail", { status: 429 }) })).rejects.toThrow(/busy/)
  })
})

it("aborts subprocesses and caps their output", async () => {
  const dir = await mkdtemp(join(tmpdir(), "dna-provider-test-")), executable = join(dir, "claude")
  try {
    await writeFile(executable, '#!/usr/bin/env node\nsetInterval(()=>{},1000)', { mode: 0o700 })
    const controller = new AbortController()
    const pending = runClaude(request, { executable, signal: controller.signal }); controller.abort()
    await expect(pending).rejects.toThrow(/cancelled/)
    await writeFile(executable, '#!/usr/bin/env node\nprocess.stdout.write("x".repeat(600000));setInterval(()=>{},1000)', { mode: 0o700 })
    await expect(runClaude(request, { executable, timeoutMs: 5000 })).rejects.toThrow(/too much data/)
  } finally { await rm(dir, { recursive: true, force: true }) }
})
it("bounds API output and rejects truncated proposals", async () => {
  const options = { key: "test-key", model: "test-model" }
  await expect(runApi(request, { ...options, fetcher: async () => new Response("x".repeat(600000)) })).rejects.toThrow(/size limit/)
  await expect(runApi(request, { ...options, fetcher: async () => new Response(JSON.stringify({ stop_reason: "max_tokens", content: [] })) })).rejects.toThrow(/too long/)
})
