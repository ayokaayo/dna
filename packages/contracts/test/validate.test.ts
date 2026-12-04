import { describe, expect, it } from "vitest"
import { catalog, validateScreen, type Contract, type ExampleNode } from "../src/index.ts"

const screen = (root: ExampleNode) => ({ version: 1, root })

describe("validateScreen", () => {
  it("accepts every contract example as a screen", () => {
    for (const [name, contract] of Object.entries(catalog) as Array<[string, Contract]>) {
      for (const ex of contract.examples) {
        const node = { type: name, props: ex.props as Record<string, unknown>, ...(ex.slots && { slots: ex.slots }) }
        expect(validateScreen(screen(node)), `${name} / ${ex.name}`).toEqual([])
      }
    }
  })

  it("reports unknown components, bad props and unknown props with paths", () => {
    const issues = validateScreen(
      screen({
        type: "Stack",
        slots: {
          default: [
            { type: "Carousel" },
            { type: "Button", props: { label: "Go", variant: "blue", colour: "red" } },
          ],
        },
      }),
    )
    expect(issues.map((i) => i.path)).toEqual([
      "$.root.slots.default[0].type",
      "$.root.slots.default[1].props.variant",
      "$.root.slots.default[1].props.colour",
    ])
  })

  it("enforces slot types, limits and composition rules", () => {
    const issues = validateScreen(
      screen({
        type: "Dialog",
        props: { title: "Delete?" },
        slots: {
          actions: [
            { type: "Button", props: { label: "Yes", variant: "primary" } },
            { type: "Button", props: { label: "Sure", variant: "primary" } },
            { type: "Text", slots: { default: "hi" } },
            { type: "Button", props: { label: "No" } },
          ],
        },
      }),
    )
    const messages = issues.map((i) => `${i.path}: ${i.message}`).join("\n")
    expect(messages).toMatch(/actions: takes at most 3/)
    expect(messages).toMatch(/actions\[2\]\.type: .*accepts Button, not Text/)
    expect(messages).toMatch(/at most one primary action \(found 2\)/)
  })

  it("allows a boxless icon button only inside a component that draws a box", () => {
    const close = { type: "Button", props: { label: "Close", iconStart: "x", hideLabel: true, variant: "tertiary" } }
    const alone = validateScreen(screen({ type: "Stack", slots: { default: [close] } }))
    expect(alone).toHaveLength(1)
    expect(alone[0]!.path).toBe("$.root.slots.default[0]")
    expect(alone[0]!.message).toMatch(/inside a component that draws a box/)
    const nested = { type: "Surface", slots: { default: [{ type: "Stack", slots: { default: [close] } }] } }
    expect(validateScreen(screen(nested))).toEqual([])
    const boxed = { ...close, props: { ...close.props, variant: "secondary" } }
    expect(validateScreen(screen({ type: "Stack", slots: { default: [boxed] } }))).toEqual([])
  })

  it("checks text slots and sequences", () => {
    expect(validateScreen(screen({ type: "Text", slots: { default: [{ type: "Text", slots: { default: "x" } }] } }))[0]!.message).toMatch(/takes text/)
    const seq = validateScreen(
      screen({ type: "DialogTrigger", slots: { default: [{ type: "Dialog", props: { title: "A" } }, { type: "Button", props: { label: "B" } }] } }),
    )
    expect(seq.some((i) => /expected Button, Dialog/.test(i.message))).toBe(true)
  })

  it("rejects malformed specs", () => {
    expect(validateScreen(null)).toHaveLength(1)
    expect(validateScreen({ version: 2 }).map((i) => i.path)).toEqual(["$.version", "$.root"])
  })

  it("reports a slot that holds something other than text or a list, instead of crashing", () => {
    const wrong = (value: unknown) => validateScreen(screen({ type: "Stack", slots: { default: value as never } }))
    expect(wrong({ type: "Button", props: { label: "Go" } })).toEqual([
      { code: "slot-takes-nodes", path: "$.root.slots.default", message: 'The "default" slot takes a list of components, not an object' },
    ])
    expect(wrong(3)[0]!.message).toMatch(/not a number/)
    expect(wrong(null)[0]!.message).toMatch(/not null/)
    expect(wrong(true)[0]!.message).toMatch(/not a boolean/)
    expect(wrong([{ type: "Text", slots: { default: "ok" } }])).toEqual([])
  })

  it("reports props and slots that are not objects, with one issue each", () => {
    const props = validateScreen({ version: 1, root: { type: "Button", props: "label" } })
    expect(props.map((i) => i.code)).toEqual(["invalid-prop"])
    expect(props[0]!.path).toBe("$.root.props")
    const slots = validateScreen({ version: 1, root: { type: "Stack", slots: ["x"] } })
    expect(slots).toEqual([{ code: "invalid-node", path: "$.root.slots", message: "slots must be an object of slot name to text or a list of nodes, not a list" }])
    expect(validateScreen({ version: 1, root: { type: "Stack", slots: "x" } })[0]!.message).toMatch(/not a string/)
  })
})

describe("issue codes", () => {
  it("gives every issue a stable code, with expected values and a suggestion where it can", () => {
    const issues = validateScreen(
      screen({
        type: "Stack",
        slots: {
          default: [
            { type: "Buton", props: { label: "Go" } },
            { type: "Button", props: { label: "Go", variant: "blue", lable: "x" } },
          ],
          defualt: [],
        },
      }),
    )
    const byCode = Object.fromEntries(issues.map((i) => [i.code, i]))
    expect(Object.keys(byCode).sort()).toEqual(["invalid-prop", "unknown-component", "unknown-prop", "unknown-slot"])
    expect(byCode["unknown-component"]!.suggestion).toBe("Button")
    expect(byCode["unknown-prop"]!.suggestion).toBe("label")
    expect(byCode["unknown-slot"]!.suggestion).toBe("default")
    expect(byCode["invalid-prop"]!.expected).toContain("primary")
  })

  it("counts swapped letters as one typo", () => {
    const [issue] = validateScreen(screen({ type: "Crad" }))
    expect(issue!.suggestion).toBe("Card")
  })

  it("offers no suggestion when nothing is close", () => {
    const [issue] = validateScreen(screen({ type: "Carousel" }))
    expect(issue!.code).toBe("unknown-component")
    expect(issue!.suggestion).toBeUndefined()
  })

  it("codes slot and composition issues", () => {
    const codes = validateScreen(
      screen({
        type: "Dialog",
        props: { title: "Delete?" },
        slots: {
          actions: [
            { type: "Button", props: { label: "Yes", variant: "primary" } },
            { type: "Button", props: { label: "Sure", variant: "primary" } },
            { type: "Text", slots: { default: "hi" } },
            { type: "Button", props: { label: "No" } },
          ],
        },
      }),
    ).map((i) => i.code)
    expect(codes).toEqual(expect.arrayContaining(["slot-too-many", "slot-type", "composition"]))
  })
})
