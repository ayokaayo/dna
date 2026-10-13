/** Behaviour of the AI-native components: what the conformance suite's examples can't show by rendering alone. */
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CodeBlock, Conversation, Message, PromptInput, Suggestions } from "../src/index.ts"

afterEach(cleanup)

describe("PromptInput", () => {
  it("Enter sends the trimmed text and clears; Shift+Enter breaks the line; Send waits for text", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<PromptInput onSubmit={onSubmit} />)
    const field = screen.getByRole("textbox", { name: "Message" })
    expect(screen.getByRole("button", { name: "Send" }).hasAttribute("disabled")).toBe(true)
    await user.type(field, "  Hello{Shift>}{Enter}{/Shift}there ")
    expect((field as HTMLTextAreaElement).value).toBe("  Hello\nthere ")
    await user.keyboard("{Enter}")
    expect(onSubmit).toHaveBeenCalledWith("Hello\nthere")
    expect((field as HTMLTextAreaElement).value).toBe("")
  })

  it("with mod-enter, Enter breaks the line and Ctrl+Enter sends", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<PromptInput submitOn="mod-enter" onSubmit={onSubmit} />)
    await user.type(screen.getByRole("textbox"), "a{Enter}b")
    expect(onSubmit).not.toHaveBeenCalled()
    await user.keyboard("{Control>}{Enter}{/Control}")
    expect(onSubmit).toHaveBeenCalledWith("a\nb")
  })

  it("while streaming, Stop replaces Send, Escape stops, and Enter sends nothing", async () => {
    const user = userEvent.setup()
    const onStop = vi.fn()
    const onSubmit = vi.fn()
    render(<PromptInput isStreaming onStop={onStop} onSubmit={onSubmit} />)
    expect(screen.queryByRole("button", { name: "Send" })).toBeNull()
    await user.type(screen.getByRole("textbox"), "next{Enter}")
    expect(onSubmit).not.toHaveBeenCalled()
    await user.keyboard("{Escape}")
    await user.click(screen.getByRole("button", { name: "Stop" }))
    expect(onStop).toHaveBeenCalledTimes(2)
  })
})

describe("Message", () => {
  it("is an article named by its author, busy while streaming, with no actions until done", () => {
    render(<Message role="assistant" author="DNA" status="streaming" text="Half an" />)
    const article = screen.getByRole("article", { name: "DNA" })
    expect(article.getAttribute("aria-busy")).toBe("true")
    expect(screen.queryByRole("toolbar")).toBeNull()
    expect(article.querySelector(".motion-caret")).not.toBeNull()
  })

  it("says what the agent is doing before any text arrives", () => {
    render(<Message role="assistant" status="streaming" activity="Reading 3 files" />)
    expect(screen.getByRole("status", { name: "Reading 3 files" })).toBeTruthy()
  })

  it("feedback is a pair of toggles: one rating at a time, pressed again to take it back", async () => {
    const user = userEvent.setup()
    const onFeedback = vi.fn()
    render(<Message role="assistant" text="Done." onFeedback={onFeedback} />)
    const up = screen.getByRole("button", { name: "Good response" })
    const down = screen.getByRole("button", { name: "Bad response" })
    await user.click(up)
    expect(up.getAttribute("aria-pressed")).toBe("true")
    await user.click(down)
    expect(up.getAttribute("aria-pressed")).toBe("false")
    expect(down.getAttribute("aria-pressed")).toBe("true")
    await user.click(down)
    expect(onFeedback.mock.calls.map((c) => c[0])).toEqual(["up", "down", null])
  })

  it("copy says Copied, and a failed answer offers Retry once, beside its error", async () => {
    const user = userEvent.setup()
    const onCopy = vi.fn()
    const onRetry = vi.fn()
    const { unmount } = render(<Message role="assistant" text="Copy me" onCopy={onCopy} />)
    await user.click(screen.getByRole("button", { name: "Copy" }))
    expect(onCopy).toHaveBeenCalledWith("Copy me")
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy()
    unmount()
    render(<Message role="assistant" status="error" error="Timed out." onRetry={onRetry} />)
    expect(screen.getAllByRole("button", { name: "Retry" })).toHaveLength(1)
    expect(screen.getByText("Timed out.").closest("p")?.textContent).toBe("Error: Timed out.")
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("only an agent's message can stream", () => {
    expect(() => render(<Message role="user" status="streaming" text="x" />)).toThrow(/Only assistant messages/)
  })
})

describe("Suggestions", () => {
  it("sends the full prompt when it has one, else the label", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<Suggestions onSelect={onSelect} items={[{ id: "a", label: "Short" }, { id: "b", label: "Long", prompt: "The long prompt" }]} />)
    await user.click(screen.getByRole("button", { name: "Short" }))
    await user.click(screen.getByRole("button", { name: "Long" }))
    expect(onSelect.mock.calls.map((c) => c[0])).toEqual([{ id: "a", prompt: "Short" }, { id: "b", prompt: "The long prompt" }])
  })
})

describe("CodeBlock", () => {
  it("is named by its file, keeps line numbers out of the copy, and scrolling code takes focus", async () => {
    const user = userEvent.setup()
    const onCopy = vi.fn()
    render(<CodeBlock filename="a.ts" lineNumbers code={"one\ntwo"} onCopy={onCopy} />)
    const group = screen.getByRole("group", { name: "a.ts" })
    expect([...group.querySelectorAll("[aria-hidden].select-none")].map((n) => n.textContent)).toEqual(["1", "2"])
    expect(group.querySelector("pre")?.getAttribute("tabindex")).toBe("0")
    await user.click(screen.getByRole("button", { name: "Copy code" }))
    expect(onCopy).toHaveBeenCalledWith("one\ntwo")
  })
})

describe("Conversation", () => {
  it("shows the empty title and suggestions until there is a message, then the messages in a polite log", () => {
    const { rerender } = render(<Conversation emptyTitle="Ask me" suggestions={<Suggestions items={[{ id: "a", label: "Go" }]} />} />)
    expect(screen.getByRole("heading", { name: "Ask me" })).toBeTruthy()
    rerender(<Conversation emptyTitle="Ask me"><Message role="user" text="Hi" /></Conversation>)
    expect(screen.queryByRole("heading", { name: "Ask me" })).toBeNull()
    const log = screen.getByRole("log", { name: "Conversation" })
    expect(log.getAttribute("aria-live")).toBe("polite")
    expect(log.querySelectorAll("article")).toHaveLength(1)
  })
})
