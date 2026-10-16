import { spawn } from "node:child_process"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { parseReply, replyJsonSchema, resolveReply, type AssistantReply, type AssistantRequest } from "../src/assistant-protocol.ts"
import { contextFor, POLICY } from "./context.ts"

const MAX_OUTPUT = 512 * 1024
function textJson(text: string): unknown {
  return JSON.parse(text.trim().replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "")) as unknown
}
/** No shell, user-supplied arguments, model tools, project instructions or inherited API keys. */
export async function runClaude(request: AssistantRequest, options: { executable?: string; timeoutMs?: number; signal?: AbortSignal } = {}): Promise<AssistantReply> {
  const cwd = await mkdtemp(join(tmpdir(), "dna-assistant-"))
  try {
    const prompt = contextFor(request)
    const env: NodeJS.ProcessEnv = {}
    for (const name of ["PATH", "HOME", "USER", "LOGNAME", "TMPDIR", "LANG", "LC_ALL", "TERM", "HTTPS_PROXY", "HTTP_PROXY", "NO_PROXY", "NODE_EXTRA_CA_CERTS"]) if (process.env[name]) env[name] = process.env[name]
    const raw = await new Promise<string>((resolve, reject) => {
      const child = spawn(options.executable ?? "claude", ["-p", "--model", process.env.DNA_CLAUDE_MODEL ?? "fable", "--fallback-model", "opus", "--effort", "medium", "--output-format", "json", "--json-schema", JSON.stringify(replyJsonSchema), "--system-prompt", POLICY, "--tools", "", "--max-turns", "2", "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}', "--setting-sources", "project", "--disable-slash-commands", "--safe-mode", "--no-session-persistence"], { cwd, env, stdio: ["pipe", "pipe", "pipe"] })
      let output = "", bytes = 0, failure: Error | undefined, killTimer: ReturnType<typeof setTimeout> | undefined
      const stop = (message: string) => {
        if (failure) return
        failure = new Error(message)
        child.kill("SIGTERM")
        killTimer = setTimeout(() => {
          child.kill("SIGKILL")
          // A helper may inherit stdout and keep `close` pending after the CLI exits.
          // Release our pipes and settle the request independently of that descendant.
          child.stdin.destroy(); child.stdout.destroy(); child.stderr.destroy()
          cleanup(); reject(failure)
        }, 1000)
      }
      const timer = setTimeout(() => stop("Claude timed out. Your workspace is unchanged; try a smaller request."), options.timeoutMs ?? 180000)
      const abort = () => stop("Request cancelled. Your workspace is unchanged.")
      options.signal?.addEventListener("abort", abort, { once: true })
      const cleanup = () => { clearTimeout(timer); clearTimeout(killTimer); options.signal?.removeEventListener("abort", abort) }
      child.on("error", () => { cleanup(); reject(new Error("Claude could not start. Open Claude Code locally and check your subscription connection.")) })
      child.stdout.on("data", (chunk: Buffer) => {
        bytes += chunk.length
        if (bytes > MAX_OUTPUT) stop("Claude returned too much data. Try a smaller request.")
        else output += chunk.toString()
      })
      child.stderr.on("data", (chunk: Buffer) => { bytes += chunk.length; if (bytes > MAX_OUTPUT) stop("Claude returned too much diagnostic output.") })
      child.stdin.on("error", () => {})
      child.on("close", code => {
        cleanup()
        if (failure) reject(failure)
        else if (code !== 0) reject(new Error("Claude is unavailable. Check your local login or subscription limit, then retry."))
        else resolve(output)
      })
      if (options.signal?.aborted) abort()
      child.stdin.end(prompt)
    })
    const envelope = textJson(raw) as { is_error?: boolean; structured_output?: unknown; result?: string }
    if (envelope.is_error) throw new Error("Claude could not complete the request. Check your subscription and retry.")
    const reply = parseReply(envelope.structured_output ?? textJson(envelope.result ?? ""))
    resolveReply(reply, request.workspace)
    return reply
  } finally { await rm(cwd, { recursive: true, force: true }) }
}

export async function runApi(request: AssistantRequest, options: { key: string; model: string; signal?: AbortSignal; fetcher?: typeof fetch }): Promise<AssistantReply> {
  const signal = options.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(110000)]) : AbortSignal.timeout(110000)
  const response = await (options.fetcher ?? fetch)("https://api.anthropic.com/v1/messages", {
    method: "POST", signal,
    headers: { "content-type": "application/json", "x-api-key": options.key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: options.model, max_tokens: 12000, system: POLICY, messages: [{ role: "user", content: contextFor(request) }], output_config: { format: { type: "json_schema", schema: replyJsonSchema } } }),
  })
  if (!response.ok) throw new Error(response.status === 429 ? "The assistant is busy. Try again shortly." : "The assistant connection failed. Your workspace is unchanged.")
  if (Number(response.headers.get("content-length")) > MAX_OUTPUT) throw new Error("Assistant response exceeded the size limit.")
  const reader = response.body?.getReader()
  if (!reader) throw new Error("The assistant returned an empty response.")
  const chunks: Uint8Array[] = []
  let bytes = 0
  while (true) {
    const item = await reader.read()
    if (item.done) break
    bytes += item.value.length
    if (bytes > MAX_OUTPUT) { await reader.cancel(); throw new Error("Assistant response exceeded the size limit.") }
    chunks.push(item.value)
  }
  const envelope = JSON.parse(Buffer.concat(chunks).toString()) as { stop_reason?: string; content?: { type: string; text?: string }[] }
  if (envelope.stop_reason === "max_tokens") throw new Error("The proposal was too long. Ask for a smaller change.")
  const reply = parseReply(textJson(envelope.content?.filter(c => c.type === "text").map(c => c.text ?? "").join("") ?? ""))
  resolveReply(reply, request.workspace)
  return reply
}
