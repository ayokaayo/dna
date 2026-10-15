import { cleanup, render } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"
import { AssistantPanel, Conversation, Message } from "../src/index.ts"
afterEach(cleanup)

it("keeps assistant framing and empty conversations typographic", () => {
  const { container } = render(<AssistantPanel title="kaayo assistant"><Conversation emptyTitle="Your workspace" /></AssistantPanel>)
  expect(container.querySelectorAll("svg")).toHaveLength(0)
})
it("identifies the assistant by its author without adding a logo", () => {
  const { container } = render(<Message role="assistant" author="kaayo assistant" text="Your settings are ready." actions={[]} />)
  expect(container.textContent).toContain("kaayo assistant")
  expect(container.querySelectorAll("svg")).toHaveLength(0)
})
