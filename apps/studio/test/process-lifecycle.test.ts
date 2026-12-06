import { EventEmitter } from "node:events"
import { PassThrough } from "node:stream"
import { expect, it, vi } from "vitest"
import { initialWorkspace } from "../src/fixtures.ts"
import { runClaude } from "../server/providers.ts"

// A descendant retaining an inherited pipe prevents the subprocess `close` event.
// Deliberately never emit it: the deadline must still release the HTTP concurrency slot.
const child = Object.assign(new EventEmitter(), {
  stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough(), kill: vi.fn(() => true),
})
vi.mock("node:child_process", () => ({ spawn: () => child }))
it("settles the deadline without relying on a subprocess close event", async () => {
  await expect(runClaude({ message: "Explain DNA", workspace: initialWorkspace, revision: 0, history: [] }, { timeoutMs: 10 })).rejects.toThrow(/timed out/)
  expect(child.kill.mock.calls).toEqual([["SIGTERM"], ["SIGKILL"]])
  expect(child.stdout.destroyed).toBe(true)
  expect(child.stderr.destroyed).toBe(true)
}, 2500)
