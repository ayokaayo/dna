import { afterEach, describe, expect, it, vi } from "vitest"
import { createServer, type Server } from "node:http"
import handler from "../server/hosted.ts"
const servers: Server[] = []
afterEach(async () => { vi.unstubAllEnvs(); await Promise.all(servers.splice(0).map(server => new Promise<void>(resolve => { server.closeAllConnections(); server.close(() => resolve()) }))) })
async function endpoint() {
  const server = createServer((req, res) => { void handler(req, res) }); servers.push(server)
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve))
  return `http://127.0.0.1:${(server.address() as { port: number }).port}`
}
describe("hosted boundary", () => {
  it("reports missing credentials and refuses paid requests without them", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", ""); vi.stubEnv("DNA_API_MODEL", ""); vi.stubEnv("DNA_ASSISTANT_ACCESS_TOKEN", "")
    const url = await endpoint()
    expect(await (await fetch(url)).json()).toMatchObject({ available: false, provider: "api" })
    expect((await fetch(url, { method: "POST" })).status).toBe(503)
  })
  it("checks origin and access token before processing any workspace", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-secret"); vi.stubEnv("DNA_API_MODEL", "test-model"); vi.stubEnv("DNA_ASSISTANT_ACCESS_TOKEN", "test-access")
    const url = await endpoint()
    const status = await (await fetch(url)).text()
    expect(status).not.toContain("test-secret"); expect(status).not.toContain("test-access")
    const headers = { origin: "https://dna.miguelangelo.tech", "content-type": "application/json", "x-dna-studio": "workspace-v1" }
    expect((await fetch(url, { method: "POST", headers: { ...headers, origin: "https://evil.example", authorization: "Bearer test-access" }, body: "{}" })).status).toBe(403)
    expect((await fetch(url, { method: "POST", headers, body: "{}" })).status).toBe(401)
    expect((await fetch(url, { method: "POST", headers: { ...headers, authorization: "Bearer wrong" }, body: "{}" })).status).toBe(401)
    expect((await fetch(url, { method: "POST", headers: { ...headers, authorization: "Bearer test-access" }, body: "{}" })).status).toBe(400)
  })
})
