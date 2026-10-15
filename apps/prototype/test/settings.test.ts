import { afterEach, describe, expect, it, vi } from "vitest"
import { createSettingsStore } from "../src/settings.ts"

afterEach(() => vi.useRealTimers())

describe("workspace settings", () => {
  it("rejects blank names and malformed URLs without starting a save", async () => {
    const store = createSettingsStore()
    store.edit("name", "   ")
    store.edit("slug", "BAD / URL")
    await store.save()
    expect(store.getSnapshot().status).toBe("error")
    expect(store.getSnapshot().errors).toEqual({ name: expect.any(String), slug: expect.any(String) })
    expect(store.getSnapshot().saved.slug).toBe("meridian")
    store.edit("name", "Corrected name")
    expect(store.getSnapshot().errors).toEqual({ slug: expect.any(String) })
  })

  it("keeps every edit on a reserved URL rejection, then saves the correction", async () => {
    vi.useFakeTimers()
    const store = createSettingsStore()
    store.edit("name", "Studio Meridian")
    store.edit("slug", "taken")
    store.edit("access", "workspace")
    const rejected = store.save()
    await vi.runAllTimersAsync()
    await rejected
    expect(store.getSnapshot()).toMatchObject({ status: "error", errors: { slug: expect.any(String) }, draft: { name: "Studio Meridian", slug: "taken", access: "workspace" }, saved: { slug: "meridian" } })
    store.edit("slug", "studio-meridian")
    const corrected = store.save()
    await vi.runAllTimersAsync()
    await corrected
    expect(store.getSnapshot()).toMatchObject({ status: "success", saved: { name: "Studio Meridian", slug: "studio-meridian", access: "workspace" }, errors: {} })
  })

  it("fails once, preserves the draft and retries successfully", async () => {
    vi.useFakeTimers()
    const store = createSettingsStore()
    store.edit("name", "Retained work")
    store.failNextSave()
    const failed = store.save()
    await vi.runAllTimersAsync()
    await failed
    expect(store.getSnapshot()).toMatchObject({ status: "error", failure: "network", draft: { name: "Retained work" }, saved: { name: "Meridian" } })
    const retry = store.save()
    await vi.runAllTimersAsync()
    await retry
    expect(store.getSnapshot()).toMatchObject({ status: "success", saved: { name: "Retained work" } })
  })

  it("guards duplicate submissions and edits during a pending save", async () => {
    vi.useFakeTimers()
    const store = createSettingsStore()
    store.edit("name", "One request")
    const first = store.save()
    await store.save()
    store.edit("name", "Must not replace pending data")
    store.discard()
    store.failNextSave()
    expect(store.getSnapshot().failNext).toBe(false)
    expect(vi.getTimerCount()).toBe(1)
    expect(store.getSnapshot().attempts).toBe(1)
    expect(store.getSnapshot()).toMatchObject({ status: "pending", draft: { name: "One request" } })
    await vi.runAllTimersAsync()
    await first
    expect(store.getSnapshot().saved.name).toBe("One request")
  })

  it("discards to the last successful save, not the initial fixture", async () => {
    vi.useFakeTimers()
    const store = createSettingsStore()
    store.edit("name", "Saved name")
    const save = store.save()
    await vi.runAllTimersAsync()
    await save
    store.edit("name", "Discard me")
    store.edit("access", "workspace")
    store.discard()
    expect(store.getSnapshot()).toMatchObject({ draft: { name: "Saved name", access: "invite" }, status: "idle", errors: {} })
  })

  it("ignores an obsolete result without losing the draft", async () => {
    vi.useFakeTimers()
    const store = createSettingsStore()
    store.edit("name", "Retain after cancellation")
    const save = store.save()
    store.cancelPending()
    await vi.runAllTimersAsync()
    await save
    expect(store.getSnapshot()).toMatchObject({ status: "idle", draft: { name: "Retain after cancellation" }, saved: { name: "Meridian" } })
  })

  it("bounds names and URL lengths to the documented input limits", async () => {
    const store = createSettingsStore()
    store.edit("name", "a".repeat(81))
    store.edit("slug", "a".repeat(49))
    await store.save()
    expect(Object.keys(store.getSnapshot().errors)).toEqual(["name", "slug"])
  })
})
