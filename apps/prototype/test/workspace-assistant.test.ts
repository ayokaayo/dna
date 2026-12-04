import { describe, expect, it } from "vitest"
import { workspaceReply } from "../src/workspace-assistant.ts"
import { initialState, reduce } from "../src/state.ts"

describe("workspace assistant context", () => {
  it("routes summary requests and explains settings without release instructions", () => {
    expect(workspaceReply("Add a workspace summary")).toEqual({ kind: "summary" })
    expect(workspaceReply("How does saving work?")).toMatchObject({ kind: "answer", text: expect.stringContaining("Save changes") })
    expect(workspaceReply("Explain access options")).toMatchObject({ kind: "answer", text: expect.stringContaining("Invite only") })
    expect(workspaceReply("hello")).toMatchObject({ kind: "answer", text: expect.not.stringMatching(/release|shipping|2\.5/) })
  })
  it("keeps workspace conversations separate and resets only that conversation", () => {
    let state = initialState()
    state = reduce(state, { type: "say", id: "release", text: "Draft release", time: "10:00" })
    state = reduce(state, { type: "say", id: "workspace", text: "Help with settings", time: "10:00", scope: "settings" })
    expect(state.turns[1]).toMatchObject({ scope: "settings" })
    const releaseReset = reduce(state, { type: "reset" })
    expect(releaseReset.turns.map(t => t.id)).toEqual(["workspace"])
    state = reduce(state, { type: "workspaceChatReset" })
    expect(state.turns.map(t => t.id)).toEqual(["release"])
  })
})
