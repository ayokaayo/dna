import { describe, expect, it } from "vitest"
import { initialWorkspace, screens, themes } from "../src/fixtures.ts"
import { apply, checkWorkspace, discard, newSession, propose, undo, importWorkspace } from "../src/workspace.ts"

describe("workspace boundary", () => {
  it("accepts every curated screen/theme combination", () => {
    for (const screen of Object.values(screens)) for (const theme of Object.values(themes)) {
      expect(checkWorkspace({ version: 1, screen: screen.spec, theme }).ok).toBe(true)
    }
  })
  it("rejects unsafe URLs at any nesting depth and arbitrary CSS", () => {
    const value = structuredClone(initialWorkspace)
    value.screen.root = { type: "Link", props: { label: "Bad", href: "javascript:alert(1)" } }
    expect(checkWorkspace(value).ok).toBe(false)
    value.screen = initialWorkspace.screen
    value.theme.type.text = ["Inter;}body{display:none}"]
    expect(checkWorkspace(value).ok).toBe(false)
    value.theme = { ...themes.zero, overrides: { "color.bg.canvas@light": "red" } }
    expect(checkWorkspace(value).ok).toBe(false)
  })
  it("rejects invalid props, invalid themes, excessive depth, size and pollution keys", () => {
    const value = structuredClone(initialWorkspace)
    value.screen.root = { type: "Button", props: { label: "Save", invented: true } }
    expect(checkWorkspace(value).ok).toBe(false)
    expect(checkWorkspace({ ...initialWorkspace, theme: { ...themes.zero, shape: { radius: 999 } } }).ok).toBe(false)
    let deep: unknown = "text"
    for (let i = 0; i < 40; i++) deep = { child: deep }
    expect(checkWorkspace(deep).ok).toBe(false)
    expect(checkWorkspace({ huge: "x".repeat(270000) }).ok).toBe(false)
    expect(checkWorkspace(JSON.parse('{"__proto__":{}}')).ok).toBe(false)
    expect(checkWorkspace(null).ok).toBe(false)
    expect(checkWorkspace({ ...initialWorkspace, theme: { ...themes.zero, name: "a".repeat(33) } }).ok).toBe(false)
  })
})

describe("review lifecycle", () => {
  it("previews without applying; apply creates undo history; discard preserves history", () => {
    const start = newSession(initialWorkspace)
    const candidate = { ...initialWorkspace, theme: themes.punch }
    const pending = propose(start, { title: "Punch", explanation: "Theme", baseRevision: 0, workspace: candidate })
    expect(pending.applied.theme.name).toBe("zero")
    expect(pending.pending?.workspace.theme.name).toBe("punch")
    const applied = apply(pending)
    expect(applied.applied.theme.name).toBe("punch")
    expect(undo(applied).applied.theme.name).toBe("zero")
    const next = propose(applied, { title: "Orbit", explanation: "Theme", baseRevision: applied.revision, workspace: { ...candidate, theme: themes.orbit } })
    expect(discard(next).history).toEqual(applied.history)
    expect(discard(next).applied).toEqual(applied.applied)
  })
  it("rejects stale and invalid proposals, and undo clears a pending change", () => {
    const start = newSession(initialWorkspace)
    expect(() => propose(start, { title: "Stale", explanation: "", baseRevision: 99, workspace: initialWorkspace })).toThrow(/changed/)
    const pending = propose(start, { title: "Theme", explanation: "", baseRevision: 0, workspace: { ...initialWorkspace, theme: themes.punch } })
    expect(undo(pending).pending).toBeNull()
    expect(undo(pending).revision).toBeGreaterThan(pending.revision)
  })
  it("round trips workspace, screen and theme exports through validation", () => {
    for (const item of [initialWorkspace, initialWorkspace.screen, themes.orbit]) {
      expect(checkWorkspace(importWorkspace(JSON.stringify(item), initialWorkspace)).ok).toBe(true)
    }
    expect(() => importWorkspace("not json", initialWorkspace)).toThrow()
  })
})
