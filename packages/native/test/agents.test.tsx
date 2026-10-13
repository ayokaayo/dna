/** Behaviour of the AI-native components on native, matching @dna/web's agents suite where a phone allows. */
import { fireEvent, render, screen } from "@testing-library/react-native"
import { Conversation, Message, PromptInput, Suggestions } from "../src/index.ts"

describe("PromptInput", () => {
  it("Send waits for text, sends it trimmed and clears; while streaming Stop takes its place", async () => {
    const onSubmit = jest.fn()
    const onStop = jest.fn()
    const { rerender } = await render(<PromptInput onSubmit={onSubmit} onStop={onStop} />)
    expect(screen.getByRole("button", { name: "Send" }).props.accessibilityState.disabled).toBe(true)
    await fireEvent.changeText(screen.getByLabelText("Message"), "  Hello ")
    await fireEvent.press(screen.getByRole("button", { name: "Send" }))
    expect(onSubmit).toHaveBeenCalledWith("Hello")
    expect(screen.getByLabelText("Message").props.value).toBe("")
    await rerender(<PromptInput isStreaming onSubmit={onSubmit} onStop={onStop} />)
    expect(screen.queryByRole("button", { name: "Send" })).toBeNull()
    await fireEvent.press(screen.getByRole("button", { name: "Stop" }))
    expect(onStop).toHaveBeenCalledTimes(1)
  })
})

describe("Message", () => {
  it("is busy and has no actions while streaming; says what it is doing before text", async () => {
    await render(<Message role="assistant" status="streaming" activity="Searching the web" />)
    expect(screen.getByTestId("dna:Message").props.accessibilityState.busy).toBe(true)
    expect(screen.getByRole("status", { name: "Searching the web" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull()
  })

  it("feedback toggles one rating at a time and takes it back", async () => {
    const onFeedback = jest.fn()
    await render(<Message role="assistant" text="Done." onFeedback={onFeedback} />)
    await fireEvent.press(screen.getByLabelText("Good response"))
    await fireEvent.press(screen.getByLabelText("Bad response"))
    expect(screen.getByLabelText("Good response").props.accessibilityState.checked).toBe(false)
    expect(screen.getByLabelText("Bad response").props.accessibilityState.checked).toBe(true)
    await fireEvent.press(screen.getByLabelText("Bad response"))
    expect(onFeedback.mock.calls.map((c) => c[0])).toEqual(["up", "down", null])
  })

  it("copy hands the text to the app and says Copied", async () => {
    const onCopy = jest.fn()
    await render(<Message role="assistant" text="Copy me" onCopy={onCopy} />)
    await fireEvent.press(screen.getByRole("button", { name: "Copy" }))
    expect(onCopy).toHaveBeenCalledWith("Copy me")
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy()
  })
})

describe("Suggestions and Conversation", () => {
  it("an empty conversation shows its title and suggestions; a pick sends its prompt", async () => {
    const onSelect = jest.fn()
    await render(<Conversation emptyTitle="Ask me" suggestions={<Suggestions onSelect={onSelect} items={[{ id: "b", label: "Long", prompt: "The long prompt" }]} />} />)
    expect(screen.getByRole("heading", { name: "Ask me" })).toBeTruthy()
    await fireEvent.press(screen.getByRole("button", { name: "Long" }))
    expect(onSelect).toHaveBeenCalledWith({ id: "b", prompt: "The long prompt" })
  })
})
