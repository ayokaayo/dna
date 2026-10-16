import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, expect, it } from "vitest"
import { AssistantPanel, Tabs, TextField } from "../src/index.ts"
afterEach(cleanup)
it("preserves a draft when switching between assistant and manual tools", async () => {
  const user = userEvent.setup()
  render(<AssistantPanel><Tabs keepMounted label="Workspace tools" tabs={[{ id: "assistant", label: "Assistant" }, { id: "manual", label: "Parameters" }]}><TextField label="Draft message" /><TextField label="Theme name" /></Tabs></AssistantPanel>)
  await user.type(screen.getByRole("textbox", { name: "Draft message" }), "Keep this draft")
  const original = screen.getByRole("textbox", { name: "Draft message" })
  await user.click(screen.getByRole("tab", { name: "Parameters" }))
  expect(original.isConnected).toBe(true)
  expect(original.closest('.tab-panel')?.classList.contains("hidden")).toBe(true)
  await user.click(screen.getByRole("tab", { name: "Assistant" }))
  expect(screen.getByRole("textbox", { name: "Draft message" })).toBe(original)
  expect((original as HTMLInputElement).value).toBe("Keep this draft")
})
