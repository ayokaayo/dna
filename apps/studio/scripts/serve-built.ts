/** Local production-build smoke server. Never enables a paid provider. */
import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import { resolve, extname } from "node:path"
import { fileURLToPath } from "node:url"

process.env.ANTHROPIC_API_KEY = ""
process.env.DNA_API_MODEL = ""
process.env.DNA_ASSISTANT_ACCESS_TOKEN = ""
const { default: handler } = await import(new URL("../generated/hosted.mjs", import.meta.url).href)
const root = fileURLToPath(new URL("../dist/", import.meta.url))
const mime: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" }
createServer(async (req, res) => {
  if (req.url === "/api/assistant") { await handler(req, res); return }
  const path = new URL(req.url ?? "/", "http://127.0.0.1").pathname
  const file = resolve(root, `.${path.endsWith("/") ? `${path}index.html` : path}`)
  if (!file.startsWith(root)) { res.writeHead(403).end(); return }
  try { res.setHeader("content-type", mime[extname(file)] ?? "application/octet-stream"); res.setHeader("x-robots-tag", "noindex"); res.end(await readFile(file)) }
  catch { res.writeHead(404).end("Not found") }
}).listen(4311, "127.0.0.1", () => console.log("Built DNA workspace: http://127.0.0.1:4311"))
