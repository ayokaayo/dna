import type { IncomingHttpHeaders } from "node:http"
import type { Plugin } from "vite"
import { parseRequest } from "../src/assistant-protocol.ts"
import { runClaude } from "./providers.ts"
import { json, readBody } from "./http.ts"

export function localOriginAllowed(headers: IncomingHttpHeaders, port: number): boolean {
  const hosts = [`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`]
  return hosts.includes(headers.host ?? "") && headers.origin === `http://${headers.host}` &&
    (!headers["sec-fetch-site"] || headers["sec-fetch-site"] === "same-origin") &&
    headers["x-dna-studio"] === "workspace-v1" && /^application\/json(?:;|$)/i.test(String(headers["content-type"]))
}
export function localAssistant(): Plugin {
  let busy = false
  return { name: "dna-local-assistant", configureServer(server) {
    server.middlewares.use("/api/assistant", async (req, res) => {
      const port = server.config.server.port ?? 4310
      if (req.method === "GET") {
        json(res, 200, { available: true, provider: "local", model: process.env.DNA_CLAUDE_MODEL ?? "fable", message: "Connected through your local Claude subscription." })
        return
      }
      if (req.method !== "POST") { json(res, 405, { error: "Use POST." }); return }
      if (!localOriginAllowed(req.headers, port)) { json(res, 403, { error: "The local assistant accepts same-origin workspace requests only." }); return }
      if (busy) { json(res, 429, { error: "Another local request is finishing. Try again shortly." }); return }
      busy = true
      const controller = new AbortController()
      res.on("close", () => controller.abort())
      try {
        const request = parseRequest(await readBody(req))
        const reply = await runClaude(request, { signal: controller.signal })
        if (!res.destroyed) json(res, 200, reply)
      } catch (error) {
        if (!res.destroyed) json(res, 400, { error: error instanceof Error ? error.message.slice(0, 1200) : "The assistant could not complete this request." })
      } finally { busy = false }
    })
  } }
}
