import type { IncomingMessage, ServerResponse } from "node:http"
import { createHash, timingSafeEqual } from "node:crypto"
import { parseRequest } from "../src/assistant-protocol.ts"
import { runApi } from "./providers.ts"
import { json, readBody } from "./http.ts"

/** Hosted path never calls the local CLI or exposes the subscription. */
export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  const key = process.env.ANTHROPIC_API_KEY
  const model = process.env.DNA_API_MODEL
  const token = process.env.DNA_ASSISTANT_ACCESS_TOKEN
  const available = Boolean(key && model && token)
  if (req.method === "GET") {
    json(res, 200, { available, provider: "api", requiresAccessCode: available, message: available ? "Enter your workspace access code to connect." : "The hosted assistant is not connected yet. Explore the library and try the canvas; local chat uses Claude Code." })
    return
  }
  if (req.method !== "POST") { json(res, 405, { error: "Use POST." }); return }
  if (!available || !key || !model || !token) { json(res, 503, { error: "The hosted assistant is not connected yet. Your visual workspace is fully available." }); return }
  const origins = ["https://dna.miguelangelo.tech", ...[process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].filter(Boolean).map(host => `https://${host}`)]
  if (!origins.includes(String(req.headers.origin)) || req.headers["x-dna-studio"] !== "workspace-v1" || !/^application\/json(?:;|$)/i.test(String(req.headers["content-type"])) || (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin")) {
    json(res, 403, { error: "Use the DNA workspace to access the assistant." }); return
  }
  const sent = String(req.headers.authorization ?? "").replace(/^Bearer /, "")
  const hash = (value: string) => createHash("sha256").update(value).digest()
  if (!timingSafeEqual(hash(sent), hash(token))) { json(res, 401, { error: "Enter a valid workspace access code." }); return }
  const controller = new AbortController()
  res.on("close", () => controller.abort())
  try {
    const request = parseRequest(await readBody(req))
    const reply = await runApi(request, { key, model, signal: controller.signal })
    if (!res.destroyed) json(res, 200, reply)
  } catch (error) {
    if (!res.destroyed) json(res, 400, { error: error instanceof Error ? error.message.slice(0, 1200) : "The assistant could not complete this request." })
  }
}
