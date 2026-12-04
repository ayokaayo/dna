/**
 * Runs one coding agent in a workspace and reads its transcript back as numbers: turns, cost, tokens,
 * the commands it ran, how many were checks (validate, tsc, eslint) and looks (shot, preview), and how
 * many files it wrote. Claude Code and Codex, both non-interactive, both limited to the workspace.
 */
import { spawn } from "node:child_process"
import { createWriteStream } from "node:fs"
import { join } from "node:path"

export type Agent = "claude" | "codex"
export const AGENTS: readonly Agent[] = ["claude", "codex"]

export interface AgentRun {
  agent: Agent
  model: string | null
  exitCode: number | null
  timedOut: boolean
  durationMs: number
  /** Claude: assistant turns as it counts them. Codex: completed items (commands, edits, messages). */
  turns: number
  costUsd: number | null
  tokens: { input: number; output: number; cacheRead: number }
  commands: string[]
  writes: number
  checks: number
  looks: number
  errors: string[]
}

const PROMPT = "Read AGENTS.md, TASK.md and BRIEF.md in this folder, then build the screen they describe. Work until the check named in AGENTS.md passes. Do not ask questions; make reasonable choices and list them in one short paragraph at the end."

/** Files anywhere under the workspace (acceptEdits), and a shell limited to reading, running the checks and small scripts. */
const CLAUDE_TOOLS = ["Read", "Write", "Edit", "Glob", "Grep", ...["npx", "node", "python3", "cd", "pwd", "ls", "cat", "head", "tail", "wc", "find", "grep", "rg", "mkdir", "cp", "mv", "touch", "echo", "printf", "sed", "awk", "sort", "cut", "tr", "diff", "readlink", "jq"].map((c) => `Bash(${c}:*)`)]

/**
 * Claude Code without the person's own setup: only the workspace's settings (no user plugins, hooks or
 * permissions), no MCP servers, no skills. The workspace's CLAUDE.md still loads. Auth stays the user's.
 */
const CLAUDE_ISOLATION = ["--setting-sources", "project", "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}', "--disable-slash-commands"]

const CHECK = /\b(dna (validate|theme check)|tsc\b|eslint\b)/
const LOOK = /\bdna (shot|preview)\b/

export interface AgentOptions {
  model?: string | undefined
  maxTurns: number
  timeoutMs: number
  /** Where the raw transcript (one JSON event per line) is written. */
  transcript: string
  /** Codex: a CODEX_HOME holding only auth and a minimal config, so the person's skills and plugins stay out. */
  codexHome?: string | undefined
}

function argsFor(agent: Agent, ws: string, o: AgentOptions): string[] {
  if (agent === "claude") {
    return [
      "-p", PROMPT,
      "--output-format", "stream-json", "--verbose",
      "--max-turns", String(o.maxTurns),
      "--permission-mode", "acceptEdits",
      "--no-session-persistence",
      ...CLAUDE_ISOLATION,
      ...(o.model ? ["--model", o.model] : []),
      "--allowedTools", ...CLAUDE_TOOLS,
    ]
  }
  return ["exec", "-C", ws, "-s", "workspace-write", "--skip-git-repo-check", "--json", "-o", join(ws, ".codex-last.md"), ...(o.model ? ["-m", o.model] : []), PROMPT]
}

type Json = Record<string, unknown>
const obj = (v: unknown): Json | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : null)
const num = (v: unknown) => (typeof v === "number" ? v : 0)

/** Folds one transcript event into the run's numbers. */
function fold(run: AgentRun, event: Json): void {
  if (run.agent === "claude") {
    if (event.type === "assistant") {
      const content = obj(event.message)?.content
      for (const block of Array.isArray(content) ? content : []) {
        const b = obj(block)
        if (b?.type !== "tool_use") continue
        const input = obj(b.input) ?? {}
        if (b.name === "Bash" && typeof input.command === "string") run.commands.push(input.command)
        else if (b.name === "Write" || b.name === "Edit") run.writes++
      }
    } else if (event.type === "result") {
      run.turns = num(event.num_turns)
      run.costUsd = typeof event.total_cost_usd === "number" ? event.total_cost_usd : run.costUsd
      const usage = obj(event.usage) ?? {}
      run.tokens = { input: num(usage.input_tokens), output: num(usage.output_tokens), cacheRead: num(usage.cache_read_input_tokens) }
      if (event.is_error) run.errors.push(String(event.result ?? event.subtype ?? "error"))
    }
    return
  }
  const item = obj(event.item)
  if (event.type === "item.completed" && item) {
    run.turns++
    if (item.type === "command_execution" && typeof item.command === "string") run.commands.push(item.command)
    else if (item.type === "file_change") run.writes += Array.isArray(item.changes) ? item.changes.length : 1
  } else if (event.type === "turn.completed") {
    const usage = obj(event.usage) ?? {}
    run.tokens.input += num(usage.input_tokens)
    run.tokens.output += num(usage.output_tokens)
    run.tokens.cacheRead += num(usage.cached_input_tokens)
  } else if (event.type === "error" || event.type === "turn.failed") {
    run.errors.push(JSON.stringify(event).slice(0, 300))
  }
}

export function runAgent(agent: Agent, ws: string, o: AgentOptions): Promise<AgentRun> {
  const run: AgentRun = { agent, model: o.model ?? null, exitCode: null, timedOut: false, durationMs: 0, turns: 0, costUsd: null, tokens: { input: 0, output: 0, cacheRead: 0 }, commands: [], writes: 0, checks: 0, looks: 0, errors: [] }
  const started = Date.now()
  const log = createWriteStream(o.transcript)
  // The agent is not in a Claude Code session of its own: an inherited CLAUDECODE would make it think it is nested.
  const { CLAUDECODE: _c, CLAUDE_CODE_ENTRYPOINT: _e, ...env } = process.env
  if (agent === "codex" && o.codexHome) env.CODEX_HOME = o.codexHome
  const child = spawn(agent, argsFor(agent, ws, o), { cwd: ws, env, stdio: ["ignore", "pipe", "pipe"] })
  const timer = setTimeout(() => {
    run.timedOut = true
    child.kill("SIGTERM")
    setTimeout(() => child.kill("SIGKILL"), 5000).unref()
  }, o.timeoutMs)
  let rest = ""
  const take = (chunk: string) => {
    rest += chunk
    const lines = rest.split("\n")
    rest = lines.pop() ?? ""
    for (const line of lines) {
      if (!line.trim()) continue
      log.write(line + "\n")
      try {
        fold(run, JSON.parse(line) as Json)
      } catch {
        /* a non-JSON line (a warning, a banner): kept in the transcript, not counted */
      }
    }
  }
  child.stdout.setEncoding("utf8").on("data", take)
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => log.write(`[stderr] ${chunk}`))
  return new Promise((resolve) => {
    child.on("close", (code) => {
      clearTimeout(timer)
      if (rest.trim()) take("\n")
      log.end()
      run.exitCode = code
      run.durationMs = Date.now() - started
      run.checks = run.commands.filter((c) => CHECK.test(c)).length
      run.looks = run.commands.filter((c) => LOOK.test(c)).length
      resolve(run)
    })
  })
}
