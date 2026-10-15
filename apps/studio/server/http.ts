import type { IncomingMessage, ServerResponse } from "node:http"
import { MAX_JSON_BYTES } from "../src/workspace.ts"

export function json(res: ServerResponse, status: number, value: unknown) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" })
  res.end(JSON.stringify(value))
}
export async function readBody(req: IncomingMessage & { body?: unknown }): Promise<unknown> {
  if (req.body !== undefined) {
    if (Buffer.byteLength(typeof req.body === "string" ? req.body : JSON.stringify(req.body)) > MAX_JSON_BYTES) throw new Error("Request exceeds 256 KB.")
    return typeof req.body === "string" ? JSON.parse(req.body) as unknown : req.body
  }
  if (Number(req.headers["content-length"]) > MAX_JSON_BYTES) throw new Error("Request exceeds 256 KB.")
  let size = 0
  const chunks: Buffer[] = []
  req.setTimeout(15000, () => req.destroy())
  for await (const chunk of req) {
    const buffer = Buffer.from(chunk as Uint8Array)
    size += buffer.length
    if (size > MAX_JSON_BYTES) throw new Error("Request exceeds 256 KB.")
    chunks.push(buffer)
  }
  req.setTimeout(0)
  return JSON.parse(Buffer.concat(chunks).toString()) as unknown
}
