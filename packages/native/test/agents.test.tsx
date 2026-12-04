/** Behaviour of the AI-native components on native, matching @dna/web's agents suite where a phone allows. */
import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { BRAND_BLOB, DNA_LOADING_MOTION } from "@dna/contracts"
import { Keyboard, View, type KeyboardEvent } from "react-native"
import { AgentQuestion, AgentRuns, ApprovalRequest, ContextMeter, Conversation, DiffReview, Message, Plan, PromptInput, Suggestions, ThinkingIndicator, ThinkingMarkProvider, ToolCall } from "../src/index.ts"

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

describe("Conversation and the keyboard", () => {
  it("pads its bottom by the part the keyboard covers, and drops it when the keyboard hides", async () => {
    const handlers: Record<string, (e: KeyboardEvent) => void> = {}
    jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, fn: (e: KeyboardEvent) => void) => {
      handlers[name] = fn
      return { remove: () => {} }
    }) as never)
    // The conversation fills a 800pt-tall window from y 100 (under a header) to 800; a 300pt keyboard covers its last 300.
    const measure = jest.spyOn(View.prototype as unknown as { measureInWindow: (cb: (...a: number[]) => void) => void }, "measureInWindow")
    measure.mockImplementation((cb) => cb(0, 100, 390, 700))
    await render(<Conversation composer={<PromptInput />}><Message role="user" text="Hi" /></Conversation>)
    const root = () => screen.getByTestId("dna:Conversation")
    const show = Object.keys(handlers).find((k) => k.endsWith("Show"))!
    const hide = Object.keys(handlers).find((k) => k.endsWith("Hide"))!
    const event = (screenY: number) => ({ endCoordinates: { screenY, height: 800 - screenY, screenX: 0, width: 390 }, duration: 0, easing: "keyboard" }) as unknown as KeyboardEvent
    await act(async () => handlers[show]!(event(500)))
    expect(root().props.style).toMatchObject({ paddingBottom: 300 })
    await act(async () => handlers[hide]!(event(800)))
    expect(root().props.style).toMatchObject({ paddingBottom: 0 })
    measure.mockRestore()
  })
})

describe("human in the loop", () => {
  it("an approval sends the remember choice and then shows its outcome", async () => {
    const onApprove = jest.fn()
    await render(<ApprovalRequest title="Send 3 emails" allowRemember onApprove={onApprove} />)
    await fireEvent.press(screen.getByRole("checkbox", { name: "Don't ask again for this tool" }))
    await fireEvent.press(screen.getByRole("button", { name: "Approve" }))
    expect(onApprove).toHaveBeenCalledWith({ remember: true })
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull()
    expect(screen.getByText("Approved")).toBeTruthy()
  })

  it("a question answers with one press, or toggles and Send with multiple", async () => {
    const onAnswer = jest.fn()
    const { unmount } = await render(<AgentQuestion title="Where?" allowOther={false} options={[{ id: "s", label: "Staging", recommended: true }]} onAnswer={onAnswer} />)
    await fireEvent.press(screen.getByRole("button", { name: "Staging, recommended" }))
    expect(onAnswer).toHaveBeenLastCalledWith({ ids: ["s"] })
    await unmount()
    await render(<AgentQuestion title="Which?" multiple allowOther={false} options={[{ id: "a", label: "A" }, { id: "b", label: "B" }]} onAnswer={onAnswer} />)
    await fireEvent.press(screen.getByRole("button", { name: "B" }))
    expect(screen.getByRole("button", { name: "B" }).props.accessibilityState.selected).toBe(true)
    await fireEvent.press(screen.getByRole("button", { name: "Send" }))
    expect(onAnswer).toHaveBeenLastCalledWith({ ids: ["b"] })
  })

  it("a plan speaks each step's state; a tool call opens to its output", async () => {
    await render(<Plan title="Ship" steps={[{ id: "a", label: "Build", status: "done" }]} />)
    expect(screen.getByLabelText("Done: Build")).toBeTruthy()
    await render(<ToolCall name="search_web" title="Searched the web" output="5 results" />)
    const line = screen.getByRole("button", { name: "Searched the web, Done" })
    await fireEvent.press(line)
    expect(screen.getByText("5 results")).toBeTruthy()
  })
})

describe("Markdown", () => {
  it("draws an agent's answer as Markdown with headings, list items and linked citations", async () => {
    await render(<Message role="assistant" text={"## Changes\n\n- **Sidebar** remembers [1]"} sources={[{ id: "a", title: "Sidebar", href: "https://example.com/sidebar" }]} />)
    expect(screen.getByRole("heading", { name: "Changes" })).toBeTruthy()
    expect(screen.getAllByRole("link", { name: "Sidebar" }).length).toBeGreaterThanOrEqual(2)
    expect(screen.getByTestId("dna:Markdown")).toBeTruthy()
  })
})

describe("DiffReview", () => {
  it("speaks lines in words, decides a change, undoes it, and decides the rest at once", async () => {
    const onDecide = jest.fn()
    const files = [
      {
        path: "src/grid.ts",
        hunks: [
          { id: "a", lines: [{ kind: "remove" as const, text: "4," }, { kind: "add" as const, text: "{ base: 2 }," }] },
          { id: "b", lines: [{ kind: "add" as const, text: "gap: sm" }] },
        ],
      },
    ]
    await render(<DiffReview title="Make the grid reflow" files={files} onDecide={onDecide} />)
    expect(screen.getByLabelText("Removed: 4,")).toBeTruthy()
    expect(screen.getByLabelText("2 added, 1 removed")).toBeTruthy()
    await fireEvent.press(screen.getAllByRole("button", { name: "Accept" })[0]!)
    expect(onDecide).toHaveBeenLastCalledWith({ hunkId: "a", decision: "accepted" })
    await fireEvent.press(screen.getByRole("button", { name: "Undo" }))
    expect(onDecide).toHaveBeenLastCalledWith({ hunkId: "a", decision: "pending" })
    await fireEvent.press(screen.getByRole("button", { name: "Reject all" }))
    expect(onDecide).toHaveBeenCalledWith({ hunkId: "b", decision: "rejected" })
    expect(screen.getByText("2 rejected")).toBeTruthy()
  })
})

describe("ThinkingIndicator", () => {
  it("a ThinkingMarkProvider swaps the mark and keeps the label", async () => {
    await render(
      <ThinkingMarkProvider mark={() => <View testID="brand-mark" />}>
        <ThinkingIndicator label="Reading" />
      </ThinkingMarkProvider>,
    )
    expect(screen.getByTestId("brand-mark")).toBeTruthy()
    expect(screen.getByLabelText("Reading")).toBeTruthy()
  })

  it("draws DNA's liquid loading mark by default: its blobs at their first keyframe, under the liquid filter", async () => {
    await render(<ThinkingIndicator label="Reading" />)
    const tree = JSON.stringify(screen.toJSON())
    // Each blob's group sits at its first keyframe (react-native-svg turns the transform into a matrix).
    for (const b of DNA_LOADING_MOTION.blobs) expect(tree).toContain(`${b.translate[0]},${b.translate[1]}]`)
    expect(tree).toContain('"RNSVGFeGaussianBlur"')
    expect(tree.split(BRAND_BLOB).length - 1).toBe(DNA_LOADING_MOTION.blobs.length)
  })
})

describe("ContextMeter", () => {
  it("carries the meter role with its value as a count and a share; past the warning level it says so and offers its action", async () => {
    const onAction = jest.fn()
    const { rerender } = await render(<ContextMeter used={84000} limit={200000} />)
    const meter = screen.getByTestId("dna:ContextMeter")
    expect(meter.props.role).toBe("meter")
    expect(meter.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 42, text: "84k of 200k tokens, 42%" })
    await rerender(<ContextMeter used={160000} limit={200000} variant="full" actionLabel="Summarize the chat" onAction={onAction} />)
    expect(screen.getByTestId("dna:ContextMeterBar").props.accessibilityValue.text).toBe("160k of 200k tokens, 80%")
    expect(screen.getByText(/Filling up/)).toBeTruthy()
    await fireEvent.press(screen.getByRole("button", { name: "Summarize the chat" }))
    expect(onAction).toHaveBeenCalledTimes(1)
  })
})

describe("AgentRuns", () => {
  const runs = [
    { id: "notes", title: "Draft the release notes", status: "done" as const },
    { id: "tests", title: "Fix the flaky test", status: "running" as const, progress: { done: 3, total: 5 } },
    { id: "deploy", title: "Ship the pricing page", status: "waiting" as const, detail: "Waiting for approval" },
  ]

  it("orders what needs the person first, opens runs and stops a running one", async () => {
    const onOpen = jest.fn()
    const onStop = jest.fn()
    await render(<AgentRuns runs={runs} onOpen={onOpen} onStop={onStop} />)
    const opens = screen.getAllByRole("button").map((b) => b.props.accessibilityLabel).filter(Boolean)
    expect(opens.slice(0, 1)).toEqual(["Needs you: Ship the pricing page. Waiting for approval"])
    expect(opens).toContain("Running: Fix the flaky test. 3 of 5")
    await fireEvent.press(screen.getByRole("button", { name: "Review" }))
    await fireEvent.press(screen.getByRole("button", { name: "Done: Draft the release notes" }))
    await fireEvent.press(screen.getByRole("button", { name: "Stop Fix the flaky test" }))
    expect(onOpen.mock.calls).toEqual([["deploy"], ["notes"]])
    expect(onStop).toHaveBeenCalledWith("tests")
  })

  it("says so when nothing is running", async () => {
    await render(<AgentRuns runs={[]} />)
    expect(screen.getByText("No agents running")).toBeTruthy()
  })
})
