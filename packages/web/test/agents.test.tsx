/** Behaviour of the AI-native components: what the conformance suite's examples can't show by rendering alone. */
import { cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { brandMotionAt, brandMotionValues, contextLevel, formatTokens, DNA_LOADING_MOTION, DNA_SIGNATURE_MOTION } from "@dna/contracts"
import { readFileSync } from "node:fs"
import { afterEach, describe, expect, it, vi } from "vitest"
import { AgentQuestion, AgentRuns, ApprovalRequest, ContextMeter, Attachment, DiffReview, CodeBlock, Conversation, Markdown, Message, Plan, PromptInput, Reasoning, Suggestions, ThinkingDots, ThinkingIndicator, ThinkingMarkProvider, ToolCall } from "../src/index.ts"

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

describe("ApprovalRequest", () => {
  it("approves with the remember choice, then shows the outcome in place of the buttons", async () => {
    const user = userEvent.setup()
    const onApprove = vi.fn()
    render(<ApprovalRequest title="Send 3 emails" allowRemember onApprove={onApprove} />)
    const group = screen.getByRole("group", { name: "Send 3 emails" })
    expect(group.textContent).toContain("Medium risk")
    await user.click(screen.getByRole("checkbox", { name: "Don't ask again for this tool" }))
    await user.click(screen.getByRole("button", { name: "Approve" }))
    expect(onApprove).toHaveBeenCalledWith({ remember: true })
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull()
    expect(screen.getByRole("status").textContent).toBe("Approved")
  })

  it("a high risk asks with a danger button while the box stays light; a decided one names who decided", () => {
    const { unmount } = render(<ApprovalRequest title="Delete staging" risk="high" approveLabel="Delete" />)
    expect(screen.getByRole("button", { name: "Delete" }).className).toContain("bg-bg-danger")
    expect(screen.getByText("High risk")).toBeTruthy()
    expect(screen.getByRole("group").className).toContain("border-border-default")
    unmount()
    render(<ApprovalRequest title="Merge" status="denied" decidedBy="Vinna Garciano" />)
    expect(screen.getByRole("status").textContent).toBe("Denied by Vinna Garciano")
  })

  it("an outcome passed in wins over one decided here", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<ApprovalRequest title="Publish" />)
    await user.click(screen.getByRole("button", { name: "Approve" }))
    rerender(<ApprovalRequest title="Publish" status="expired" />)
    expect(screen.getByRole("status").textContent).toBe("Expired")
  })
})

describe("DiffReview", () => {
  const files = [
    {
      path: "src/grid.ts",
      hunks: [
        { id: "a", header: "Metrics grid", lines: [{ kind: "context" as const, text: "grid(" }, { kind: "remove" as const, text: "  4," }, { kind: "add" as const, text: "  { base: 2, medium: 4 }," }] },
        { id: "b", lines: [{ kind: "add" as const, text: "gap: sm" }] },
        { id: "c", lines: [{ kind: "remove" as const, text: "legacy()" }] },
      ],
    },
  ]

  it("names each change and speaks lines in words, then decides one, undoes it, and decides the rest at once", async () => {
    const user = userEvent.setup()
    const onDecide = vi.fn()
    render(<DiffReview title="Make the grid reflow" files={files} onDecide={onDecide} />)
    expect(screen.getByRole("group", { name: "Make the grid reflow" }).textContent).toContain("2 added")
    const first = screen.getByRole("group", { name: "Change 1 of 3, in src/grid.ts" })
    expect(first.textContent).toContain("Removed:")
    expect(first.textContent).toContain("Added:")
    await user.click(within(first).getByRole("button", { name: "Accept" }))
    expect(onDecide).toHaveBeenLastCalledWith({ hunkId: "a", decision: "accepted" })
    expect(first.textContent).toContain("Accepted")
    await user.click(screen.getByRole("button", { name: "Undo" }))
    expect(onDecide).toHaveBeenLastCalledWith({ hunkId: "a", decision: "pending" })
    await user.click(within(first).getByRole("button", { name: "Reject" }))
    await user.click(screen.getByRole("button", { name: "Accept all" }))
    expect(onDecide).toHaveBeenCalledWith({ hunkId: "b", decision: "accepted" })
    expect(onDecide).toHaveBeenCalledWith({ hunkId: "c", decision: "accepted" })
    expect(screen.queryByRole("button", { name: "Accept all" })).toBeNull()
    expect(screen.getAllByRole("status").at(-1)!.textContent).toBe("2 accepted, 1 rejected")
  })

  it("follows decisions passed in, and once locked offers no decision or Undo", async () => {
    const user = userEvent.setup()
    const decided = (decision: "pending" | "accepted") => [{ ...files[0]!, hunks: files[0]!.hunks.map((h) => (h.id === "a" ? { ...h, decision } : h)) }]
    const { rerender } = render(<DiffReview title="Grid" files={decided("pending")} />)
    await user.click(within(screen.getByRole("group", { name: "Change 2 of 3, in src/grid.ts" })).getByRole("button", { name: "Reject" }))
    rerender(<DiffReview title="Grid" files={decided("accepted")} />)
    expect(screen.getByRole("group", { name: "Change 1 of 3, in src/grid.ts" }).textContent).toContain("Accepted")
    rerender(<DiffReview title="Grid" files={decided("accepted")} isLocked />)
    expect(screen.queryByRole("button")).toBeNull()
    expect(screen.getAllByRole("status").at(-1)!.textContent).toBe("1 accepted, 2 not decided")
  })
})

describe("AgentQuestion", () => {
  it("a single choice answers with one press and keeps the answer", async () => {
    const user = userEvent.setup()
    const onAnswer = vi.fn()
    render(<AgentQuestion title="Where?" allowOther={false} options={[{ id: "s", label: "Staging", recommended: true }, { id: "p", label: "Production" }]} onAnswer={onAnswer} />)
    await user.click(screen.getByRole("button", { name: /^Staging/ }))
    expect(onAnswer).toHaveBeenCalledWith({ ids: ["s"] })
    expect(screen.getByRole("status").textContent).toBe("Answered:Staging")
  })

  it("with multiple, options toggle and Send sends them with the free text", async () => {
    const user = userEvent.setup()
    const onAnswer = vi.fn()
    render(<AgentQuestion title="Which?" multiple options={[{ id: "a", label: "A" }, { id: "b", label: "B" }]} onAnswer={onAnswer} />)
    const send = screen.getByRole("button", { name: "Send" })
    expect(send.hasAttribute("disabled")).toBe(true)
    await user.click(screen.getByRole("button", { name: "B" }))
    expect(screen.getByRole("button", { name: "B" }).getAttribute("aria-pressed")).toBe("true")
    await user.type(screen.getByRole("textbox", { name: "Something else" }), "C too")
    await user.click(send)
    expect(onAnswer).toHaveBeenCalledWith({ ids: ["b"], text: "C too" })
  })

  it("rejects a question nobody can answer", () => {
    expect(() => render(<AgentQuestion title="?" allowOther={false} />)).toThrow(/needs options/)
  })
})

describe("Plan", () => {
  it("counts done steps and speaks each step's state before its label; a draft asks to run", async () => {
    const user = userEvent.setup()
    const onRun = vi.fn()
    const { unmount } = render(<Plan title="Ship" steps={[{ id: "a", label: "Build", status: "done" }, { id: "b", label: "Test", status: "running" }]} />)
    const plan = screen.getByRole("group", { name: "Ship" })
    expect(plan.textContent).toContain("1 of 2 done")
    expect([...plan.querySelectorAll("li")].map((li) => li.textContent)).toEqual(["Done: Build", "Running: Test"])
    unmount()
    render(<Plan title="Ship" isDraft steps={[{ id: "a", label: "Build" }]} onRun={onRun} />)
    await user.click(screen.getByRole("button", { name: "Run plan" }))
    expect(onRun).toHaveBeenCalledTimes(1)
  })
})

describe("ToolCall and Reasoning", () => {
  it("a tool call opens to its input and output, and says its state in words", async () => {
    const user = userEvent.setup()
    render(<ToolCall name="search_web" title="Searched the web" input='{"q":"kumo"}' output="5 results" />)
    const line = screen.getByRole("button", { name: /Searched the web, Done/ })
    expect(line.getAttribute("aria-expanded")).toBe("false")
    await user.click(line)
    expect(line.getAttribute("aria-expanded")).toBe("true")
    expect(screen.getByRole("group", { name: "Output" }).textContent).toContain("5 results")
  })

  it("reasoning reads Thought for its duration and opens to its text", async () => {
    const user = userEvent.setup()
    render(<Reasoning duration="12s" text={"First.\n\nSecond."} />)
    await user.click(screen.getByRole("button", { name: "Thought for 12s" }))
    expect(screen.getByText("Second.")).toBeTruthy()
  })
})

describe("Attachment", () => {
  it("names its remove button after the file and reads upload progress in words", async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<Attachment name="a.png" kind="image" status="uploading" progress={40} removable onRemove={onRemove} />)
    expect(screen.getByRole("group", { name: "a.png" }).textContent).toContain("Uploading, 40%")
    await user.click(screen.getByRole("button", { name: "Remove a.png" }))
    expect(onRemove).toHaveBeenCalledTimes(1)
  })
})

describe("Markdown", () => {
  const sources = [{ id: "a", title: "Sidebar", href: "https://example.com/sidebar", site: "kumo-ui.com" }]

  it("draws an agent's answer as Markdown, its citations linked to the sources listed under it", () => {
    render(<Message role="assistant" text={"## Changes\n\n- **Sidebar** remembers [1]\n- Palette [2]"} sources={sources} />)
    expect(screen.getByRole("heading", { name: "Changes" }).tagName).toBe("H4")
    expect(screen.getAllByRole("listitem")).toHaveLength(3)
    expect(screen.getAllByRole("link", { name: "Sidebar" }).map((a) => a.getAttribute("href"))).toEqual(["https://example.com/sidebar", "https://example.com/sidebar"])
    // [2] has no source, so it is drawn but is not a link.
    expect(screen.queryByRole("link", { name: "Source 2" })).toBeNull()
    expect(screen.getByRole("list", { name: "Sources" })).toBeTruthy()
  })

  it("keeps a person's turn plain, and an agent's when asked", () => {
    const { unmount } = render(<Message role="user" text="**not bold**" />)
    expect(screen.getByText("**not bold**")).toBeTruthy()
    unmount()
    render(<Message role="assistant" format="plain" text="# not a heading" />)
    expect(screen.queryByRole("heading")).toBeNull()
  })

  it("draws code as a CodeBlock, keeps the caret at the end while streaming, and never makes unsafe links", () => {
    const { container } = render(<Message role="assistant" status="streaming" text={"Run:\n\n```bash\npnpm i\n```\n\nThen [go](javascript:alert(1)) now"} />)
    expect(screen.getByRole("group", { name: "bash" }).textContent).toContain("pnpm i")
    expect(screen.queryByRole("link")).toBeNull()
    const last = container.querySelector("[data-dna=Markdown] > p:last-child")
    expect(last?.querySelector(".motion-caret")).toBeTruthy()
  })

  it("reads tables as tables", () => {
    render(<Markdown text={"| Piece | Level |\n| --- | --- |\n| Message | compound |"} />)
    expect(screen.getByRole("columnheader", { name: "Piece" })).toBeTruthy()
    expect(screen.getByRole("cell", { name: "compound" })).toBeTruthy()
  })
})

describe("ThinkingIndicator", () => {
  it("draws DNA's liquid loading mark by default, and a ThinkingMarkProvider swaps it without touching the label", () => {
    const { container, rerender } = render(<ThinkingIndicator label="Reading" />)
    const mark = container.querySelector("svg[aria-hidden]")!
    expect(mark.getAttribute("data-motion")).toBe("liquid")
    expect(mark.querySelectorAll("filter feGaussianBlur, filter feColorMatrix")).toHaveLength(2)
    expect(mark.querySelectorAll("animateTransform")).toHaveLength(DNA_LOADING_MOTION.blobs.length * 3)
    rerender(
      <ThinkingMarkProvider mark={ThinkingDots}>
        <ThinkingIndicator label="Reading" />
      </ThinkingMarkProvider>,
    )
    expect(container.querySelectorAll(".motion-thinking > span")).toHaveLength(3)
    expect(container.querySelector("svg")).toBeNull()
    expect(screen.getByRole("status", { name: "Reading" })).toBeTruthy()
  })
})

describe("DNA's moving marks", () => {
  const source = (name: string) => readFileSync(`${process.cwd()}/../../docs/brand/dna-${name}-animated.svg`, "utf8")
  const norm = (values: string) => values.split(";").map((v) => v.trim().split(/\s+/).map(Number).join(" ")).join(";")

  it("carry every keyframe of the source SVGs, and replay them as SMIL does", () => {
    for (const [motion, name] of [[DNA_LOADING_MOTION, "loading"], [DNA_SIGNATURE_MOTION, "signature"]] as const) {
      const svg = source(name)
      const values = [...svg.matchAll(/type="(translate|rotate|scale)"[^>]*values="([^"]+)"/g)].map((m) => norm(m[2]!))
      const ours = motion.blobs.flatMap((b) => [brandMotionValues(b.translate, true), brandMotionValues(b.rotate, false), brandMotionValues(b.scale, true)])
      expect(ours).toEqual(values)
      // At a keyframe the replay lands on it exactly, and the loop closes.
      const keys = motion.blobs[0]!.rotate.length - 1
      const third = motion.blobs.map((b) => `translate(${b.translate[60]} ${b.translate[61]}) rotate(${b.rotate[30]}) scale(${b.scale[60]} ${b.scale[61]})`)
      expect(brandMotionAt(motion, (30 / keys) * motion.durationMs)).toEqual(third)
      expect(brandMotionAt(motion, motion.durationMs)).toEqual(brandMotionAt(motion, 0))
    }
  })
})

describe("ContextMeter", () => {
  it("reads tokens the way people do and turns at its warning and danger levels", () => {
    expect([950, 6200, 84000, 1_250_000].map(formatTokens)).toEqual(["950", "6.2k", "84k", "1.3M"])
    expect([contextLevel(149_999, 200_000), contextLevel(150_000, 200_000), contextLevel(180_000, 200_000)]).toEqual(["ok", "warning", "danger"])
  })

  it("is a meter spoken as a count and a share; past the warning level it says so and offers its action", async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()
    const { rerender } = render(<ContextMeter used={84000} limit={200000} />)
    const meter = screen.getByRole("meter", { name: "Context" })
    expect(meter.getAttribute("aria-valuenow")).toBe("42")
    expect(meter.getAttribute("aria-valuetext")).toBe("84k of 200k tokens, 42%")
    rerender(<ContextMeter used={184000} limit={200000} />)
    expect(screen.getByRole("meter").getAttribute("aria-valuetext")).toMatch(/92%\. Nearly full/)
    rerender(<ContextMeter used={84000} limit={200000} variant="full" actionLabel="Summarize the chat" onAction={onAction} />)
    expect(screen.queryByRole("button")).toBeNull()
    rerender(<ContextMeter used={160000} limit={200000} variant="full" actionLabel="Summarize the chat" onAction={onAction} />)
    expect(screen.getByText(/Filling up/)).toBeTruthy()
    await user.click(screen.getByRole("button", { name: "Summarize the chat" }))
    expect(onAction).toHaveBeenCalledTimes(1)
  })
})

describe("AgentRuns", () => {
  const runs = [
    { id: "notes", title: "Draft the release notes", status: "done" as const },
    { id: "tests", title: "Fix the flaky test", status: "running" as const, progress: { done: 3, total: 5 } },
    { id: "deploy", title: "Ship the pricing page", status: "waiting" as const, detail: "Waiting for approval" },
  ]

  it("puts what needs the person first, then running, then finished, each list named with its count", () => {
    render(<AgentRuns runs={runs} />)
    expect(screen.getByRole("region", { name: "Agents" })).toBeTruthy()
    const lists = screen.getAllByRole("list")
    expect(lists.map((l) => l.getAttribute("aria-labelledby") && document.getElementById(l.getAttribute("aria-labelledby")!)?.textContent)).toEqual([
      "Needs you · 1",
      "Running · 1",
      "Finished · 1",
    ])
    expect(within(lists[0]!).getByRole("button", { name: "Needs you: Ship the pricing page" })).toBeTruthy()
    expect(within(lists[1]!).getByText("3 of 5")).toBeTruthy()
  })

  it("opens a run from its title or Review, and stops a running one", async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    const onStop = vi.fn()
    render(<AgentRuns runs={runs} onOpen={onOpen} onStop={onStop} />)
    await user.click(screen.getByRole("button", { name: "Review" }))
    await user.click(screen.getByRole("button", { name: "Done: Draft the release notes" }))
    await user.click(screen.getByRole("button", { name: "Stop Fix the flaky test" }))
    expect(onOpen.mock.calls).toEqual([["deploy"], ["notes"]])
    expect(onStop).toHaveBeenCalledWith("tests")
  })

  it("says so when nothing is running", () => {
    render(<AgentRuns runs={[]} />)
    expect(screen.getByText("No agents running")).toBeTruthy()
    expect(screen.queryByRole("list")).toBeNull()
  })
})
