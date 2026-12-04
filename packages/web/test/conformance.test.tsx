/**
 * Web conformance suite. Every example in every contract is rendered and
 * checked against what the contract promises: it renders, it passes axe, and
 * it exposes the declared role with an accessible name when one is required.
 * The native renderer will run the same cases against React Native.
 */
import { catalog, type Contract, type ExampleNode } from "@dna/contracts"
import { defaultIconWeight } from "@dna/tokens"
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import type { ReactElement } from "react"
import userEvent from "@testing-library/user-event"
import axe from "axe-core"
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import { AppShell, AssistantPanel, Avatar, Button, CommandPalette, Popover, SearchBar, Sidebar, Surface, TopNav, Card, Table, Checkbox, EmptyState, List, ListItem, Dialog, DialogTrigger, Divider, Ghost, Grid, Icon, IconStyle, Counter, Kbd, Menu, Metric, PageHeader, RadioGroup, Section, Select, Tabs, Toast, ToastRegion, Tooltip, showToast, useAssistant, Banner, Switch, Text, TextArea, TextField, components, renderSpec } from "../src/index.ts"
import { RosterGrid, BarChart, Sparkline, Drawer, DatePicker, CanvasNode } from "../src/index.ts"

afterEach(cleanup)

/** Rules that need a real layout engine or a whole page; contrast is guaranteed by the token generator instead. */
const AXE_OPTIONS: axe.RunOptions = {
  runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
  rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
}

const css = readFileSync(join(__dirname, "../dist/styles.css"), "utf8")
const escapeClass = (c: string) => c.replace(/[^a-zA-Z0-9_-]/g, (ch) => `\\${ch}`)

/** Every class a component renders must exist in the built stylesheet; a typo or a non-token utility otherwise fails silently. */
function missingClasses(): string[] {
  const used = new Set([...document.body.querySelectorAll("[class]")].flatMap((el) => [...el.classList]))
  return [...used].filter((c) => !css.includes(`.${escapeClass(c)}`))
}

async function axeViolations(): Promise<string[]> {
  const result = await axe.run(document.body, AXE_OPTIONS)
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(", ")}`)
}

/** A Dialog only renders when open, so its examples run inside an open DialogTrigger. */
function caseNode(name: string, ex: { props: unknown; slots?: ExampleNode["slots"] }): ExampleNode {
  const node: ExampleNode = { type: name, props: ex.props as Record<string, unknown>, ...(ex.slots && { slots: ex.slots }) }
  // A popover's panel, which carries its role, shows only when open.
  if (name === "Popover" || name === "CommandPalette") return { ...node, props: { ...node.props, defaultOpen: true } }
  if (name !== "Dialog") return node
  return { type: "DialogTrigger", props: { defaultOpen: true }, slots: { default: [{ type: "Button", props: { label: "Open" } }, node] } }
}

describe("stylesheet", () => {
  it("references no undefined variables, so no utility can fall back to a non-token value", () => {
    const defined = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))
    const used = new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]!))
    // React Aria sets --trigger-width on popovers at runtime, to the width of the control that opened them.
    const runtime = new Set(["--trigger-width"])
    const undefinedVars = [...used].filter((v) => !defined.has(v) && !v.startsWith("--tw-") && !runtime.has(v))
    expect(undefinedVars).toEqual([])
  })
})

describe("every catalog entry has a web component", () => {
  it.each(Object.keys(catalog))("%s", (name) => {
    expect(components[name as keyof typeof components]).toBeTypeOf("function")
  })
})

for (const [name, contract] of Object.entries(catalog) as Array<[string, Contract]>) {
  describe(`${name} conformance`, () => {
    for (const ex of contract.examples) {
      it(`example "${ex.name}" renders, passes axe and meets its a11y contract`, async () => {
        render(<>{renderSpec(caseNode(name, ex))}</>)
        // DialogTrigger renders no element of its own; its Button is its visible part.
        // DialogTrigger and Tooltip render no element of their own until opened; their Button is their visible part.
        // A closed overlay Drawer shows only its trigger Button.
        const parsedProps = contract.props.parse(ex.props) as Record<string, unknown>
        const closed = name === "Drawer" && parsedProps.mode === "overlay" && !parsedProps.defaultOpen
        const root = name === "DialogTrigger" || name === "Tooltip" || name === "Menu" || closed ? "Button" : name
        expect(document.querySelector(`[data-dna="${root}"]`), "renders its root").not.toBeNull()
        expect(await axeViolations()).toEqual([])
        expect(missingClasses(), "classes missing from dist/styles.css").toEqual([])

        const { role, accessibleName } = contract.a11y
        // Parsed, so defaults such as a Spinner's "Loading" label count.
        const exampleProps = contract.props.parse(ex.props) as Record<string, unknown>
        const labelled = accessibleName === "required" || (accessibleName === "optional" && exampleProps.label)
        if (role && labelled && !closed) {
          const expected = String(exampleProps.label ?? exampleProps.title ?? exampleProps.name)
          // Password inputs have no ARIA role, so they are found by their label instead.
          // Search inputs take searchbox, the ARIA subclass of textbox.
          // An overlay Drawer is a modal dialog; inline it is a complementary aside.
          const actual = role === "textbox" && exampleProps.type === "search" ? "searchbox" : name === "Drawer" && exampleProps.mode === "overlay" ? "dialog" : role
          // External links add "(opens in a new tab)" to their name.
          // External links add "(opens in a new tab)"; a Select's trigger reads its value, then its label.
          const nameMatch = exampleProps.external
            ? `${expected} (opens in a new tab)`
            : name === "Select"
              ? (n: string) => n.endsWith(` ${expected}`)
              : name === "Calendar"
                ? (n: string) => n.startsWith(expected)
                : expected
          const el = exampleProps.type === "password" ? screen.getByLabelText(expected) : screen.getByRole(actual, { name: nameMatch })
          expect(el).toBeTruthy()
        }
        // axe over a full-month roster (about 1,100 cells) takes several seconds on CI.
      }, 30_000)
    }
  })
}

describe("Divider", () => {
  it("is a separator with its orientation, and silent when decorative", () => {
    render(<><Divider /><Divider orientation="vertical" emphasis="strong" /><Divider decorative /></>)
    const [across, down] = screen.getAllByRole("separator")
    expect(across?.getAttribute("aria-orientation")).toBe("horizontal")
    expect(down?.getAttribute("aria-orientation")).toBe("vertical")
    expect(down?.className).toContain("bg-border-strong")
    expect(screen.getAllByRole("separator")).toHaveLength(2)
  })

  it("draws every pattern in both orientations from the stylesheet", () => {
    for (const pattern of ["dotted", "dashed", "wave", "zigzag"]) {
      for (const orientation of ["horizontal", "vertical"]) {
        expect(css, `${pattern} ${orientation}`).toContain(`[data-pattern="${pattern}"][data-orientation="${orientation}"]`)
      }
    }
    render(<Divider pattern="wave" orientation="vertical" />)
    const line = screen.getByRole("separator")
    expect(line.dataset.pattern).toBe("wave")
    expect(line.dataset.orientation).toBe("vertical")
    expect(missingClasses()).toEqual([])
  })
})

describe("Surface", () => {
  it("draws every backdrop pattern from the stylesheet, in border.pattern", () => {
    for (const pattern of ["dots", "grid", "diagonal"]) expect(css, pattern).toContain(`[data-pattern="${pattern}"]`)
    expect(css).toContain("var(--dna-color-border-pattern)")
    const { container } = render(<Surface pattern="grid">x</Surface>)
    const box = container.querySelector<HTMLElement>("[data-dna=Surface]")
    expect(box?.dataset.pattern).toBe("grid")
    expect(box?.className).toContain("surface-pattern")
    cleanup()
    const plain = render(<Surface>x</Surface>).container.querySelector<HTMLElement>("[data-dna=Surface]")
    expect(plain?.dataset.pattern).toBeUndefined()
    expect(missingClasses()).toEqual([])
  })
})

describe("pending buttons", () => {
  it("show a turning spinner in place of the icon and ignore presses", async () => {
    const onPress = vi.fn()
    render(<Button label="Saving" iconStart="check" isPending onPress={onPress} />)
    const button = screen.getByRole("button", { name: /Saving/ })
    expect(button.querySelector("svg.motion-spin")).not.toBeNull()
    await userEvent.setup().click(button)
    expect(onPress).not.toHaveBeenCalled()
  })
})

describe("Avatar", () => {
  it("shows the picture, falls back to initials when it fails, and is named by the person", () => {
    render(<Avatar name="Vinna Garciano" src="https://example.com/vinna.png" />)
    const avatar = screen.getByRole("img", { name: "Vinna Garciano" })
    const img = avatar.querySelector("img")!
    expect(img.getAttribute("alt")).toBe("")
    fireEvent.error(img)
    expect(avatar.textContent).toBe("VG")
  })
})

describe("Kbd", () => {
  it("draws named keys as symbols and reads them spelled out", () => {
    render(<Kbd keys={["cmd", "shift", "P"]} />)
    const kbd = document.querySelector('[data-dna="Kbd"]')!
    expect([...kbd.querySelectorAll("kbd[aria-hidden]")].map((k) => k.textContent)).toEqual(["⌘", "⇧", "P"])
    expect(kbd.querySelector(".sr-only")?.textContent).toBe("Command Shift P")
  })
})

describe("Checkbox", () => {
  it("toggles from its label, lights its box from label hover, and links its error", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Checkbox label="I accept the terms" message={{ tone: "error", text: "Accept the terms to continue" }} onChange={onChange} />)
    const box = screen.getByRole("checkbox", { name: "I accept the terms" })
    expect(box.getAttribute("aria-describedby")).toBeTruthy()
    expect(document.getElementById(box.getAttribute("aria-describedby")!)?.textContent).toBe("Error: Accept the terms to continue")
    await user.click(screen.getByText("I accept the terms"))
    expect(onChange).toHaveBeenCalledWith(true)
    const visual = document.querySelector(".check-control")!
    expect(visual.hasAttribute("data-checked")).toBe(true)
    expect(visual.hasAttribute("data-invalid")).toBe(true)
  })
})

describe("field messages", () => {
  const tones = [
    ["error", "Error: ", "text-fg-danger"],
    ["success", "Success: ", "text-fg-success"],
    ["info", "Info: ", "text-fg-info"],
  ] as const
  const fields = {
    TextField: (m: { tone: "error" | "success" | "info"; text: string }) => <TextField label="Field" message={m} description="Hidden by the message" />,
    TextArea: (m: { tone: "error" | "success" | "info"; text: string }) => <TextArea label="Field" message={m} description="Hidden by the message" />,
    Select: (m: { tone: "error" | "success" | "info"; text: string }) => (
      <Select label="Field" message={m} description="Hidden by the message" options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />
    ),
    Checkbox: (m: { tone: "error" | "success" | "info"; text: string }) => <Checkbox label="Field" message={m} description="Hidden by the message" />,
    RadioGroup: (m: { tone: "error" | "success" | "info"; text: string }) => (
      <RadioGroup label="Field" message={m} description="Hidden by the message" options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />
    ),
  }
  for (const [name, field] of Object.entries(fields)) {
    for (const [tone, spoken, color] of tones) {
      it(`${name} shows a ${tone} message with its icon before the text, in place of the description`, () => {
        const { container, unmount } = render(field({ tone, text: "Message text" }))
        expect(screen.queryByText("Hidden by the message")).toBeNull()
        const line = screen.getByText("Message text").closest(`.${color}`) as HTMLElement
        expect(line, "tone colour").not.toBeNull()
        expect(line.textContent).toBe(`${spoken}Message text`)
        const glyph = line.firstElementChild!
        expect(glyph.getAttribute("aria-hidden")).toBe("true")
        expect(glyph.querySelector("svg")).not.toBeNull()
        const invalid = container.querySelector("[data-invalid]") !== null
        expect(invalid, "only errors mark the field invalid").toBe(tone === "error")
        const ids = [...container.querySelectorAll("[aria-describedby]")].flatMap((el) => el.getAttribute("aria-describedby")!.split(" "))
        expect(ids.some((id) => document.getElementById(id)?.textContent?.includes("Message text")), "linked to the control").toBe(true)
        unmount()
      })
    }
  }
})

describe("TextArea", () => {
  it("has the field's box, enforces its limit and counts characters", async () => {
    const user = userEvent.setup()
    render(<TextArea label="Bio" maxLength={5} />)
    const input = screen.getByRole("textbox", { name: "Bio" })
    expect(input.closest(".stroke-control")).not.toBeNull()
    await user.type(input, "abcdefgh")
    expect((input as HTMLTextAreaElement).value).toBe("abcde")
    expect(screen.getByText("5/5")).toBeTruthy()
  })
})

describe("RadioGroup", () => {
  it("is one tab stop, arrows move the choice, and the dot is round", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const options = [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }]
    render(<RadioGroup label="Pick" options={options} defaultValue="a" onChange={onChange} />)
    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Alpha" }))
    await user.keyboard("{ArrowDown}")
    expect(onChange).toHaveBeenCalledWith("b")
    expect(screen.getByRole("radio", { name: "Beta" })).toHaveProperty("checked", true)
    expect(document.querySelector(".check-control")?.className).toContain("rounded-full")
  })
})

describe("Switch", () => {
  it("toggles from its label and slides its thumb without a transform", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Switch label="Auto-merge" onChange={onChange} />)
    await user.click(screen.getByText("Auto-merge"))
    expect(onChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole("switch", { name: "Auto-merge" })).toHaveProperty("checked", true)
    expect(document.querySelector(".motion-slide")?.className).toContain("ms-[var(--dna-size-icon-lg)]")
  })
})

describe("Select", () => {
  it("has the field's box, opens from the keyboard and picks an option", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const options = [{ value: "eu", label: "Europe" }, { value: "us", label: "United States" }]
    render(<Select label="Region" options={options} defaultValue="eu" onChange={onChange} />)
    const trigger = screen.getByRole("button", { name: /Region/ })
    expect(trigger.className).toContain("stroke-control")
    await user.tab()
    await user.keyboard("{ArrowDown}")
    await user.click(await screen.findByRole("option", { name: "United States" }))
    expect(onChange).toHaveBeenCalledWith("us")
    expect(trigger.textContent).toContain("United States")
  })
})

describe("Menu", () => {
  it("opens from its button, runs an item, skips disabled ones and marks danger", async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()
    render(
      <Menu
        label="Actions"
        items={[
          { id: "edit", label: "Edit", shortcut: "⌘E" },
          { id: "share", label: "Share", isDisabled: true },
          { id: "delete", label: "Delete", variant: "danger", separatorBefore: true },
        ]}
        onAction={onAction}
      />,
    )
    const trigger = screen.getByRole("button", { name: "Actions" })
    expect(trigger.getAttribute("aria-haspopup")).toBe("true")
    await user.click(trigger)
    const menu = await screen.findByRole("menu")
    expect(missingClasses()).toEqual([])
    expect(screen.getAllByRole("separator")).toHaveLength(1)
    expect(screen.getByRole("menuitem", { name: /Share/ }).getAttribute("aria-disabled")).toBe("true")
    expect(screen.getByRole("menuitem", { name: /Delete/ }).className).toContain("text-fg-danger")
    expect(menu.textContent).toContain("⌘E")
    expect(await axeViolations()).toEqual([])
    await user.click(screen.getByRole("menuitem", { name: /Delete/ }))
    expect(onAction).toHaveBeenCalledWith("delete")
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())
  })

  it("does not close the dialog it sits in", async () => {
    const user = userEvent.setup()
    render(
      <DialogTrigger defaultOpen>
        <Button label="Open" />
        <Dialog title="Row" actions={<Menu label="More" items={[{ id: "a", label: "A" }]} />}>body</Dialog>
      </DialogTrigger>,
    )
    await user.click(screen.getByRole("button", { name: "More" }))
    expect(await screen.findByRole("menu")).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
  })
})

describe("Tabs", () => {
  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "activity", label: "Activity", count: 12 },
    { id: "archived", label: "Archived", isDisabled: true },
  ]

  it("shows the selected panel, moves with arrow keys and skips disabled tabs", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <Tabs label="Project" tabs={tabs} onChange={onChange}>
        <p>Overview panel</p>
        <p>Activity panel</p>
        <p>Archived panel</p>
      </Tabs>,
    )
    expect(screen.getByRole("tablist", { name: "Project" })).toBeTruthy()
    expect(screen.getByRole("tabpanel").textContent).toBe("Overview panel")
    await user.tab()
    await user.keyboard("{ArrowRight}")
    expect(onChange).toHaveBeenLastCalledWith("activity")
    expect(screen.getByRole("tabpanel").textContent).toBe("Activity panel")
    await user.keyboard("{ArrowRight}")
    expect(screen.getByRole("tab", { name: /Overview/ }).getAttribute("aria-selected")).toBe("true")
  })

  it("rejects a panel count that does not match the tabs", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => render(<Tabs label="Project" tabs={tabs}><p>Only one</p></Tabs>)).toThrow(/one panel per tab/)
  })
})

describe("Tabs styles", () => {
  it("progress steps read their number and done state, and show a check when done", () => {
    render(
      <Tabs
        label="Checkout"
        variant="progress"
        defaultValue="pay"
        tabs={[{ id: "cart", label: "Cart", isComplete: true }, { id: "pay", label: "Payment" }, { id: "review", label: "Review", icon: "check" }]}
      />,
    )
    expect(screen.getByRole("tab", { name: "Cart, step 1, done" }).hasAttribute("data-complete")).toBe(true)
    expect(screen.getByRole("tab", { name: "Payment, step 2" }).textContent).toContain("2")
    expect(screen.getAllByRole("tab").every((t) => t.className.includes("step"))).toBe(true)
    expect(missingClasses()).toEqual([])
  })

  it("index tabs sit in a tray, with duotone icons and a counter", () => {
    render(<Tabs label="Inbox" variant="index" tabs={[{ id: "all", label: "All", icon: "mail" }, { id: "open", label: "Open", count: 4 }]} />)
    expect(screen.getByRole("tablist").className).toContain("bg-bg-neutral")
    expect(screen.getByRole("tab", { name: "Open, 4" })).toBeTruthy()
    expect(missingClasses()).toEqual([])
  })

  it("rejects done steps outside progress", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => render(<Tabs label="X" tabs={[{ id: "a", label: "A", isComplete: true }, { id: "b", label: "B" }]} />)).toThrow(/needs variant progress/)
  })
})

describe("Counter", () => {
  it("caps what it shows but reads the full number and label", () => {
    render(<Counter value={120} label="failed checks" tone="danger" />)
    const el = document.querySelector("[data-dna=Counter]")!
    expect(el.querySelector("[aria-hidden]")?.textContent).toBe("99+")
    expect(el.querySelector(".sr-only")?.textContent).toBe("120 failed checks")
  })
})

describe("Card", () => {
  it("a linked card is one link named by its title, under a heading", () => {
    render(<Card title="Billing" description="Plan and invoices" href="#billing" level={2} />)
    const heading = screen.getByRole("heading", { level: 2, name: "Billing" })
    expect(screen.getAllByRole("link")).toHaveLength(1)
    expect(heading.contains(screen.getByRole("link", { name: "Billing" }))).toBe(true)
    expect(missingClasses()).toEqual([])
  })
})

/** A breakpoint token's value as the built stylesheet defines it, such as "600px". */
const breakpoint = (name: string) => css.match(new RegExp(`--dna-breakpoint-${name}:\\s*([\\d.]+px)`))![1]!

describe("Grid", () => {
  it("reflows by its container's size class, written with the breakpoint tokens' values", () => {
    expect(css).toContain(`@container dna-grid (width < ${breakpoint("expanded")})`)
    expect(css).toContain(`@container dna-grid (width < ${breakpoint("medium")})`)
    render(<><Grid columns={3}><p>a</p></Grid><Grid columns={4} reflow={false}><p>b</p></Grid></>)
    const [reflowing, fixed] = [...document.querySelectorAll<HTMLElement>("[data-dna=Grid]")]
    expect(reflowing!.className).toContain("grid-reflow")
    expect(reflowing!.firstElementChild!.getAttribute("data-reflow")).toBe("wide")
    expect(fixed!.hasAttribute("data-reflow")).toBe(false)
    expect(css).toContain('[data-reflow]:not([data-compact="two"])')
    expect(css).toContain('[data-reflow="wide"] > :last-child:nth-child(odd)')
    expect(missingClasses()).toEqual([])
  })
})

describe("Metric", () => {
  it("says the change's direction in words, in the sentiment's colour", () => {
    render(<Metric label="Cloud costs" value="€3,120" change={{ label: "−8%", direction: "down", sentiment: "positive" }} />)
    const el = document.querySelector("[data-dna=Metric]")!
    expect(el.textContent).toBe("Cloud costs€3,120down, −8%")
    expect(el.querySelector(".text-fg-success")).not.toBeNull()
    expect(missingClasses()).toEqual([])
  })
})

describe("navigation", () => {
  const groups = [
    { items: [{ id: "home", label: "Home", icon: "home" as const, href: "#home" }, { id: "inbox", label: "Inbox", icon: "mail" as const, href: "#inbox", count: 3 }] },
    {
      label: "Studio",
      items: [
        { id: "team", label: "Team", icon: "users" as const, href: "#team", badge: "New" },
        { id: "storage", label: "Storage", icon: "database" as const, items: [{ id: "files", label: "Files", href: "#files" }, { id: "backups", label: "Backups", href: "#backups", badge: "Beta" }] },
        { id: "old", label: "Archive", icon: "folder" as const, href: "#old", isDisabled: true },
      ],
    },
  ]

  it("a sidebar marks the current page, names each group's list and reads counts and tags after labels", () => {
    render(<Sidebar groups={groups} current="inbox" footer={<Button label="New project" hideLabel iconStart="plus" variant="tertiary" />} />)
    const nav = screen.getByRole("navigation", { name: "Main" })
    expect(screen.getByRole("link", { name: "Inbox, 3" }).getAttribute("aria-current")).toBe("page")
    expect(screen.getByRole("link", { name: "Home" }).hasAttribute("aria-current")).toBe(false)
    expect(screen.getByRole("link", { name: "Team, New" })).toBeTruthy()
    expect(screen.getByRole("list", { name: "Studio" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Archive" }).getAttribute("aria-disabled")).toBe("true")
    expect(nav.contains(screen.getByRole("button", { name: "New project" }))).toBe(true)
    expect(missingClasses()).toEqual([])
  })

  it("a section opens and closes its pages, and starts open when it holds the current page", async () => {
    const user = userEvent.setup()
    const { unmount } = render(<Sidebar groups={groups} />)
    const section = screen.getByRole("button", { name: "Storage" })
    expect(section.getAttribute("aria-expanded")).toBe("false")
    expect(screen.queryByRole("link", { name: "Files" })).toBeNull()
    await user.click(section)
    expect(section.getAttribute("aria-expanded")).toBe("true")
    expect(screen.getByRole("link", { name: "Backups, Beta" })).toBeTruthy()
    unmount()
    render(<Sidebar groups={groups} current="files" />)
    expect(screen.getByRole("button", { name: "Storage" }).getAttribute("aria-expanded")).toBe("true")
    expect(screen.getByRole("link", { name: "Files" }).getAttribute("aria-current")).toBe("page")
  })

  it("with rememberAs, a later visit starts as the user left it; without storage it still works", async () => {
    const user = userEvent.setup()
    window.localStorage.clear()
    const first = render(<Sidebar groups={groups} rememberAs="main" />)
    await user.click(screen.getByRole("button", { name: "Collapse sidebar" }))
    expect(window.localStorage.getItem("dna.sidebar.main")).toBe("collapsed")
    first.unmount()
    const second = render(<Sidebar groups={groups} rememberAs="main" />)
    expect(screen.getByRole("navigation").hasAttribute("data-collapsed")).toBe(true)
    second.unmount()
    // Without rememberAs nothing is read or written.
    render(<Sidebar groups={groups} />)
    expect(screen.getByRole("navigation").hasAttribute("data-collapsed")).toBe(false)
    const refuse = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    cleanup()
    render(<Sidebar groups={groups} rememberAs="main" />)
    expect(screen.getByRole("navigation").hasAttribute("data-collapsed")).toBe(false)
    refuse.mockRestore()
  })

  it("collapses to a rail and back; collapsed, a section's icon opens the sidebar on it", async () => {
    const user = userEvent.setup()
    const onCollapsedChange = vi.fn()
    render(<Sidebar groups={groups} onCollapsedChange={onCollapsedChange} search={<SearchBar label="Quick search" />} />)
    const nav = screen.getByRole("navigation", { name: "Main" })
    await user.click(screen.getByRole("button", { name: "Collapse sidebar" }))
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true)
    expect(nav.hasAttribute("data-collapsed")).toBe(true)
    // Rows keep their labels as names; the search is a magnifier button.
    expect(screen.getByRole("link", { name: "Inbox, 3" })).toBeTruthy()
    expect(screen.queryByRole("searchbox")).toBeNull()
    await user.click(screen.getByRole("button", { name: "Storage" }))
    expect(nav.hasAttribute("data-collapsed")).toBe(false)
    expect(screen.getByRole("button", { name: "Storage" }).getAttribute("aria-expanded")).toBe("true")
    await user.click(screen.getByRole("button", { name: "Collapse sidebar" }))
    await user.click(screen.getByRole("button", { name: "Quick search" }))
    expect(nav.hasAttribute("data-collapsed")).toBe(false)
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("searchbox", { name: "Quick search" })))
    expect(css).toContain("--dna-easing-layout")
    expect(missingClasses()).toEqual([])
  })

  it("the search answers ⌘K from anywhere, and Escape clears then leaves it", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<><button>Elsewhere</button><SearchBar size="lg" onSubmit={onSubmit} /></>)
    const box = screen.getByRole("searchbox", { name: "Search" })
    expect(box.getAttribute("aria-keyshortcuts")).toMatch(/\+K$/)
    screen.getByRole("button", { name: "Elsewhere" }).focus()
    await user.keyboard("{Meta>}k{/Meta}")
    expect(document.activeElement).toBe(box)
    await user.keyboard("invoices{Enter}")
    expect(onSubmit).toHaveBeenLastCalledWith("invoices")
    await user.keyboard("{Escape}")
    expect((box as HTMLInputElement).value).toBe("")
    await user.keyboard("{Escape}")
    expect(document.activeElement).not.toBe(box)
    expect(missingClasses()).toEqual([])
  })

  it("routes through onNavigate instead of following the href", async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    render(<TopNav brand={{ name: "kaayo", href: "#home", icon: "dna" }} items={groups[0]!.items as { id: string; label: string; href: string }[]} current="home" onNavigate={onNavigate} />)
    expect(screen.getByRole("link", { name: "kaayo" }).getAttribute("href")).toBe("#home")
    expect(screen.getByRole("link", { name: "kaayo" }).querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")
    expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBe("page")
    await user.click(screen.getByRole("link", { name: "Inbox, 3" }))
    expect(onNavigate).toHaveBeenLastCalledWith("inbox")
    expect(window.location.hash).not.toBe("#inbox")
    expect(missingClasses()).toEqual([])
  })

  it("a shell puts the screen in main, and a narrow one opens the sidebar as a drawer that closes on a pick", async () => {
    const user = userEvent.setup()
    render(
      <AppShell header={<TopNav title="Dashboard" />} sidebar={<Sidebar groups={groups} current="home" onNavigate={() => {}} />}>
        <p>Screen</p>
      </AppShell>,
    )
    expect(screen.getByRole("main", { name: "Content" }).textContent).toBe("Screen")
    // jsdom has no container queries: the CSS hides the button above the expanded size class.
    await user.click(screen.getByRole("button", { name: "Open navigation" }))
    const drawer = await screen.findByRole("dialog", { name: "Navigation" })
    // In the drawer the sidebar is always open, so it has no collapse button.
    expect(within(drawer).queryByRole("button", { name: "Collapse sidebar" })).toBeNull()
    await user.click(within(drawer).getByRole("link", { name: "Team, New" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await user.click(screen.getByRole("button", { name: "Open navigation" }))
    await user.click(await screen.findByRole("button", { name: "Close navigation" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(missingClasses()).toEqual([])
  })

  it("pads the screen by default, and lets a self-padding screen run to the edges", () => {
    const { unmount } = render(<AppShell><p>Screen</p></AppShell>)
    expect(screen.getByRole("main").className).toContain("p-lg")
    unmount()
    render(<AppShell inset="none"><p>Screen</p></AppShell>)
    expect(screen.getByRole("main").className).not.toContain("p-lg")
  })

  it("docks an assistant beside the screen, opened and closed from the top bar", async () => {
    const user = userEvent.setup()
    render(
      <AppShell header={<TopNav title="Dashboard" />} assistant={<AssistantPanel title="Ask DNA"><p>Chat</p></AssistantPanel>}>
        <p>Screen</p>
      </AppShell>,
    )
    const toggle = screen.getByRole("button", { name: "Assistant" })
    expect(toggle.getAttribute("aria-pressed")).toBe("false")
    expect(screen.queryByRole("complementary", { name: "Ask DNA" })).toBeNull()
    await user.click(toggle)
    expect(toggle.getAttribute("aria-pressed")).toBe("true")
    const panel = screen.getByRole("complementary", { name: "Ask DNA" })
    expect(panel.textContent).toContain("Chat")
    // Docked, it sits on the page beside main, not in a dialog.
    expect(screen.queryByRole("dialog")).toBeNull()
    await user.click(within(panel).getByRole("button", { name: "Close Ask DNA" }))
    expect(screen.queryByRole("complementary", { name: "Ask DNA" })).toBeNull()
    expect(toggle.getAttribute("aria-pressed")).toBe("false")
    expect(missingClasses()).toEqual([])
  })

  it("lets the screen open the assistant, and says so outside a shell", async () => {
    const user = userEvent.setup()
    function Ask() {
      const assistant = useAssistant()
      return assistant ? <Button label="Ask" onPress={() => assistant.setOpen(true)} /> : <p>No assistant</p>
    }
    const { unmount } = render(<AppShell header={<TopNav title="Dashboard" />} assistant={<AssistantPanel title="Ask DNA"><p>Chat</p></AssistantPanel>}><Ask /></AppShell>)
    expect(screen.queryByRole("complementary", { name: "Ask DNA" })).toBeNull()
    await user.click(screen.getByRole("button", { name: "Ask" }))
    expect(screen.getByRole("complementary", { name: "Ask DNA" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Assistant" }).getAttribute("aria-pressed")).toBe("true")
    unmount()
    render(<Ask />)
    expect(screen.getByText("No assistant")).toBeTruthy()
  })

  it("starts the assistant open when asked, and a panel on its own has no Close", () => {
    const { unmount } = render(<AppShell assistantOpen header={<TopNav title="Dashboard" />} assistant={<AssistantPanel><p>Chat</p></AssistantPanel>}><p>Screen</p></AppShell>)
    expect(screen.getByRole("complementary", { name: "Assistant" })).toBeTruthy()
    unmount()
    render(<AssistantPanel><p>Chat</p></AssistantPanel>)
    expect(screen.queryByRole("button", { name: "Close Assistant" })).toBeNull()
  })

  it("measures a narrow default-open assistant before waiting for ResizeObserver", () => {
    const bounds = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 390 } as DOMRect)
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} })
    try {
      render(<AppShell assistantOpen header={<TopNav title="Dashboard" />} assistant={<AssistantPanel><p>Chat</p></AssistantPanel>}><p>Screen</p></AppShell>)
      expect(screen.queryByRole("complementary", { name: "Assistant" })).toBeNull()
      expect(screen.getByRole("button", { name: "Assistant" }).getAttribute("aria-pressed")).toBe("false")
    } finally { cleanup(); bounds.mockRestore(); vi.unstubAllGlobals() }
  })

  it("has no Menu button without a sidebar, and switches layout at the size classes", () => {
    render(<AppShell header={<TopNav brand={{ name: "kaayo", href: "#home" }} />}><p>Screen</p></AppShell>)
    expect(screen.queryByRole("button", { name: "Open navigation" })).toBeNull()
    expect(css).toContain(`@container dna-shell (width < ${breakpoint("expanded")})`)
    expect(css).toContain(`@container dna-top-nav (width < ${breakpoint("medium")})`)
  })
})

describe("Popover", () => {
  const options = [
    { id: "miguel", label: "Miguel Ferreira" },
    { id: "kaayo", label: "kaayo studio" },
    { id: "atlas", label: "Atlas" },
  ]

  it("as a switcher: opens on press, filters by search, checks the current option, picks and closes", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const onAction = vi.fn()
    render(
      <Popover
        label="Switch account"
        search={{ placeholder: "Search accounts..." }}
        options={options}
        selected="miguel"
        actions={[{ id: "create", label: "Create account", icon: "plus" }]}
        trigger={<Button label="Miguel Ferreira" iconEnd="chevron-down" variant="tertiary" />}
        onSelect={onSelect}
        onAction={onAction}
      />,
    )
    const trigger = screen.getByRole("button", { name: "Miguel Ferreira" })
    await user.click(trigger)
    const panel = await screen.findByRole("dialog", { name: "Switch account" })
    expect(within(panel).getByRole("menuitemradio", { name: "Miguel Ferreira" }).getAttribute("aria-checked")).toBe("true")
    expect(document.activeElement).toBe(within(panel).getByRole("searchbox"))
    await user.keyboard("kaay")
    expect(within(panel).queryByRole("menuitemradio", { name: "Atlas" })).toBeNull()
    await user.click(within(panel).getByRole("menuitemradio", { name: "kaayo studio" }))
    expect(onSelect).toHaveBeenLastCalledWith("kaayo")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await user.click(trigger)
    await user.click(await screen.findByRole("menuitem", { name: "Create account" }))
    expect(onAction).toHaveBeenLastCalledWith("create")
    expect(missingClasses()).toEqual([])
  })

  it("as a context menu: opens on right-click and on Shift+F10, and Escape closes it", async () => {
    const user = userEvent.setup()
    render(
      <Popover label="Project actions" openOn="context" actions={[{ id: "rename", label: "Rename" }, { id: "delete", label: "Delete", variant: "danger" }]} trigger={<a href="#p">kaayo redesign</a>} />,
    )
    const link = screen.getByRole("link", { name: "kaayo redesign" })
    fireEvent.contextMenu(link, { clientX: 20, clientY: 10 })
    expect(await screen.findByRole("dialog", { name: "Project actions" })).toBeTruthy()
    await user.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    link.focus()
    await user.keyboard("{Shift>}{F10}{/Shift}")
    expect(await screen.findByRole("menuitem", { name: "Rename" })).toBeTruthy()
  })

  it("an action with items opens a submenu from the keyboard; its picks fire action", async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()
    render(
      <Popover
        label="Project actions"
        actions={[{ id: "rename", label: "Rename" }, { id: "move", label: "Move to", items: [{ id: "move-atlas", label: "Atlas" }, { id: "move-archive", label: "Archive" }] }]}
        trigger={<Button label="Actions" />}
        onAction={onAction}
      />,
    )
    await user.click(screen.getByRole("button", { name: "Actions" }))
    const move = await screen.findByRole("menuitem", { name: "Move to" })
    expect(move.getAttribute("aria-haspopup")).toBe("menu")
    await user.keyboard("{ArrowDown}{ArrowRight}")
    const submenu = await screen.findByRole("menu", { name: "Move to" })
    await user.click(within(submenu).getByRole("menuitem", { name: "Archive" }))
    expect(onAction).toHaveBeenLastCalledWith("move-archive")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("without a search, typing a letter jumps to the next option starting with it", async () => {
    const user = userEvent.setup()
    render(<Popover label="Switch account" options={options} trigger={<Button label="Accounts" />} />)
    await user.click(screen.getByRole("button", { name: "Accounts" }))
    await screen.findByRole("dialog")
    await user.keyboard("a")
    expect(document.activeElement).toBe(screen.getByRole("menuitemradio", { name: "Atlas" }))
  })

  it("as a rich tooltip: opens on focus at once, and after a rest on hover", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <Popover label="Class A operations" openOn="hover" trigger={<Button label="Class A" />}>
        <p>Writes, lists and copies.</p>
      </Popover>,
    )
    await user.hover(screen.getByRole("button", { name: "Class A" }))
    expect(screen.queryByRole("dialog")).toBeNull()
    vi.advanceTimersByTime(700)
    expect(await screen.findByRole("dialog", { name: "Class A operations" })).toBeTruthy()
    vi.useRealTimers()
  })
})

describe("CommandPalette", () => {
  const groups = [
    { label: "Pages", items: [{ id: "invoices", label: "Invoices", href: "#invoices", keywords: ["billing"] }, { id: "projects", label: "Projects", href: "#projects" }] },
    { label: "Actions", items: [{ id: "new", label: "New project", shortcut: ["N"] }] },
  ]

  it("opens from a focused independent search without losing its query on dismissal", async () => {
    const user = userEvent.setup()
    render(<><SearchBar label="Inline search" shortcut={false} /><CommandPalette groups={groups} /></>)
    const inline = screen.getByRole("searchbox", { name: "Inline search" })
    await user.type(inline, "Invoices")
    expect(screen.queryByRole("dialog")).toBeNull()
    await user.keyboard("{Meta>}k{/Meta}")
    const palette = await screen.findByRole("dialog")
    expect(document.activeElement).toBe(within(palette).getByRole("searchbox"))
    expect(within(palette).getByRole("region", { name: "Command palette results" }).getAttribute("tabindex")).toBe("0")
    await user.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(inline))
    expect((inline as HTMLInputElement).value).toBe("Invoices")
    await user.keyboard("{Control>}k{/Control}")
    expect(await screen.findByRole("dialog")).toBeTruthy()
  })

  it("⌘K opens it over the page with focus in the field; keywords find commands; Enter runs one", async () => {
    const user = userEvent.setup()
    const onRun = vi.fn()
    render(<CommandPalette groups={groups} trigger={<SearchBar label="Quick search" />} onRun={onRun} />)
    // Its SearchBar is a button that opens the palette, not a field of its own.
    expect(screen.queryByRole("searchbox", { name: "Quick search" })).toBeNull()
    expect(screen.getByRole("button", { name: "Quick search" }).getAttribute("aria-haspopup")).toBe("dialog")
    await user.keyboard("{Meta>}k{/Meta}")
    const palette = await screen.findByRole("dialog", { name: "Command palette" })
    expect(document.activeElement).toBe(within(palette).getByRole("searchbox"))
    expect(within(palette).getByRole("group", { name: "Pages" })).toBeTruthy()
    await user.keyboard("bill")
    expect(within(palette).getByRole("menuitem", { name: "Invoices" })).toBeTruthy()
    expect(within(palette).queryByRole("menuitem", { name: "Projects" })).toBeNull()
    await user.clear(within(palette).getByRole("searchbox"))
    await user.keyboard("new{ArrowDown}{Enter}")
    expect(onRun).toHaveBeenLastCalledWith("new")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(missingClasses()).toEqual([])
  })

  it("opens from its SearchBar, routes pages through onNavigate, and ⌘K closes it again", async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    render(<CommandPalette groups={groups} trigger={<SearchBar label="Quick search" />} onNavigate={onNavigate} />)
    await user.click(screen.getByRole("button", { name: "Quick search" }))
    const palette = await screen.findByRole("dialog")
    await user.click(within(palette).getByRole("menuitem", { name: "Projects" }))
    expect(onNavigate).toHaveBeenLastCalledWith("projects")
    await user.keyboard("{Control>}k{/Control}")
    expect(await screen.findByRole("dialog")).toBeTruthy()
    await user.keyboard("{Control>}k{/Control}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })
})

describe("Section", () => {
  it("is a region named by its heading, with its actions beside the heading", () => {
    render(<Section title="Members" level={3} actions={<Button label="Invite" />}><p>Body</p></Section>)
    const region = screen.getByRole("region", { name: "Members" })
    expect(screen.getByRole("heading", { level: 3, name: "Members" })).toBeTruthy()
    expect(region.contains(screen.getByRole("button", { name: "Invite" }))).toBe(true)
    expect(missingClasses()).toEqual([])
  })
})

describe("PageHeader", () => {
  const sections = [
    { id: "overview", label: "Overview", isDisabled: true },
    { id: "activity", label: "Activity", count: 12 },
    { id: "files", label: "Files" },
  ]

  it("titles the page with one heading, links back and switches sections in place", async () => {
    const user = userEvent.setup()
    const onSectionChange = vi.fn()
    render(
      <PageHeader title="kaayo" back={{ label: "Projects", href: "#projects" }} sections={sections} onSectionChange={onSectionChange} actions={<Button label="Edit" variant="primary" />}>
        <p>Overview panel</p>
        <p>Activity panel</p>
        <p>Files panel</p>
      </PageHeader>,
    )
    expect(screen.getByRole("heading", { level: 1, name: "kaayo" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Projects" }).getAttribute("href")).toBe("#projects")
    expect(screen.getByRole("tablist", { name: "Sections" })).toBeTruthy()
    // With no defaultSection, the first enabled section shows.
    expect(screen.getByRole("tabpanel").textContent).toBe("Activity panel")
    await user.click(screen.getByRole("tab", { name: "Files" }))
    expect(onSectionChange).toHaveBeenLastCalledWith("files")
    expect(screen.getByRole("tabpanel").textContent).toBe("Files panel")
    expect(missingClasses()).toEqual([])
  })

  it("stacks its actions under the title below the medium size class", () => {
    expect(css).toContain(`@container dna-page-header (width < ${breakpoint("medium")})`)
    expect(css).toContain(".page-header-row")
  })

  it("takes panels only with sections", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => render(<PageHeader title="Settings"><p>Body</p></PageHeader>)).toThrow(/only with sections/)
  })
})

describe("List", () => {
  it("wraps each row in a list item, divided by one stroke, and links rows with href", async () => {
    render(
      <List label="Files">
        <ListItem title="Report" icon="file" meta="2 MB" />
        <ListItem title="Brand" icon="folder" href="#brand" />
        <ListItem title="Old" href="#old" isDisabled />
      </List>,
    )
    expect(screen.getByRole("list", { name: "Files" })).toBeTruthy()
    const items = screen.getAllByRole("listitem")
    expect(items).toHaveLength(3)
    expect(items[0]!.className).not.toContain("border-t")
    expect(items[1]!.className).toContain("border-t")
    expect(screen.getByRole("link", { name: /Brand/ })).toBeTruthy()
    expect(missingClasses()).toEqual([])
    expect(await axeViolations()).toEqual([])
  })
})

describe("EmptyState", () => {
  it("titles itself with a heading and keeps the icon out of the reading order", () => {
    render(<EmptyState title="No files yet" icon="upload" actions={<Button label="Upload" variant="primary" />} />)
    expect(screen.getByRole("heading", { name: "No files yet" })).toBeTruthy()
    expect(document.querySelector("[data-dna=EmptyState] > svg")?.getAttribute("aria-hidden")).toBe("true")
    expect(missingClasses()).toEqual([])
  })
})

describe("Table", () => {
  const columns = [
    { id: "name", header: "Name", allowsSorting: true },
    { id: "amount", header: "Amount", kind: "number" as const, allowsSorting: true },
    { id: "status", header: "Status", kind: "badge" as const },
  ]
  const rows = [
    { id: "a", cells: { name: "Beta", amount: 20, status: { label: "Paid", tone: "success" as const } } },
    { id: "b", cells: { name: "Alpha", amount: 3 } },
    { id: "c", cells: { name: "Gamma", amount: 100 } },
  ]
  const names = () => screen.getAllByRole("rowheader").map((c) => c.textContent)

  it("hides secondary columns below medium, measured on the table, and never the row header", () => {
    render(<Table label="Invoices" columns={[columns[0]!, { ...columns[1]!, isSecondary: true }, columns[2]!]} rows={rows} />)
    expect(screen.getByRole("columnheader", { name: /Amount/ }).className).toContain("table-secondary")
    expect(screen.getAllByRole("gridcell")[0]!.className).toContain("table-secondary")
    expect(css).toContain("@container dna-table (width < 600px)")
    expect(missingClasses()).toEqual([])
    expect(() => render(<Table label="Bad" columns={[{ ...columns[0]!, isSecondary: true }]} rows={[]} />)).toThrow(/row header/)
  })

  it("sorts numbers by value and text by letter, and says the direction", async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()
    render(<Table label="Invoices" columns={columns} rows={rows} onSortChange={onSortChange} />)
    expect(names()).toEqual(["Beta", "Alpha", "Gamma"])
    await user.click(screen.getByRole("columnheader", { name: /Amount/ }))
    expect(names()).toEqual(["Alpha", "Beta", "Gamma"])
    expect(screen.getByRole("columnheader", { name: /Amount/ }).getAttribute("aria-sort")).toBe("ascending")
    await user.click(screen.getByRole("columnheader", { name: /Amount/ }))
    expect(names()).toEqual(["Gamma", "Beta", "Alpha"])
    expect(onSortChange).toHaveBeenLastCalledWith({ column: "amount", direction: "descending" })
    expect(missingClasses()).toEqual([])
    expect(await axeViolations()).toEqual([])
  })

  it("selects rows with their boxes and skips disabled rows", async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(
      <Table label="Team" selectionMode="multiple" columns={columns} rows={[...rows, { id: "d", cells: { name: "Delta" }, isDisabled: true }]} onSelectionChange={onSelectionChange} />,
    )
    await user.click(screen.getByRole("checkbox", { name: "Select Alpha" }))
    expect(onSelectionChange).toHaveBeenLastCalledWith(["b"])
    await user.click(screen.getByRole("checkbox", { name: "Select all" }))
    expect(onSelectionChange.mock.lastCall![0].sort()).toEqual(["a", "b", "c"])
    expect(await axeViolations()).toEqual([])
  })

  it("shows its empty label when there are no rows", () => {
    render(<Table label="Deploys" columns={columns} rows={[]} emptyLabel="No deploys yet" />)
    expect(screen.getByText("No deploys yet")).toBeTruthy()
  })
})

describe("Tooltip", () => {
  it("describes its button on keyboard focus, without replacing its name", async () => {
    const user = userEvent.setup()
    render(
      <Tooltip text="Copy link">
        <Button label="Copy" iconStart="copy" hideLabel />
      </Tooltip>,
    )
    await user.tab()
    const tip = await screen.findByRole("tooltip")
    expect(tip.textContent).toBe("Copy link")
    const button = screen.getByRole("button", { name: "Copy" })
    expect(button.getAttribute("aria-describedby")).toBe(tip.id)
    expect(missingClasses()).toEqual([])
  })
})

describe("Toast", () => {
  it("draws a tone's icon and says the tone before the title", () => {
    render(<Toast title="Couldn't upload" tone="danger" />)
    const toast = screen.getByRole("alert")
    expect(toast.querySelector("svg")).not.toBeNull()
    expect(toast.textContent).toContain("Error: Couldn't upload")
    cleanup()
    render(<Toast title="Moved to trash" isDismissable={false} />)
    expect(screen.getByRole("status").querySelector("svg")).toBeNull()
  })

  it("showToast puts a toast in the region; its action runs and closes it", async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()
    render(<ToastRegion />)
    showToast({ title: "Moved to trash", actionLabel: "Undo", onAction })
    const region = await screen.findByRole("region")
    await waitFor(() => expect(region.textContent).toContain("Moved to trash"))
    expect(missingClasses()).toEqual([])
    await user.click(screen.getByRole("button", { name: "Undo" }))
    expect(onAction).toHaveBeenCalledOnce()
    await waitFor(() => expect(screen.queryByText("Moved to trash")).toBeNull())
  })
})

describe("Banner", () => {
  it("speaks its tone before the title, is an alert only when it reports a failure, and dismisses", async () => {
    const user = userEvent.setup()
    const onDismiss = vi.fn()
    const { unmount } = render(<Banner title="Trial ends in 3 days" tone="warning" isDismissable onDismiss={onDismiss} actions={<Button label="Add a card" />} />)
    expect(screen.getByRole("status").textContent).toContain("Warning: Trial ends in 3 days")
    await user.click(screen.getByRole("button", { name: "Dismiss" }))
    expect(onDismiss).toHaveBeenCalledOnce()
    expect(missingClasses()).toEqual([])
    unmount()
    render(<Banner title="Sync failed" tone="danger" />)
    expect(screen.getByRole("alert").textContent).toContain("Error: Sync failed")
    expect(screen.queryByRole("button")).toBeNull()
  })
})

describe("contracts are enforced at runtime", () => {
  it("rejects props the contract forbids", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => render(<Button label="Settings" hideLabel />)).toThrow(/hideLabel requires iconStart/)
    expect(() => render(<Button label="Settings" iconStart="settings" hideLabel variant="tertiary" />)).toThrow(/draws a box/)
    expect(() =>
      render(<TextField label="Password" iconEnd="lock" endAction={{ icon: "eye", label: "Show password" }} />),
    ).toThrow(/not both/)
    expect(() => render(<Button label="" />)).toThrow(/label/)
  })
})

describe("behaviour", () => {
  it("Button calls onPress, and not when disabled", async () => {
    const user = userEvent.setup()
    const onPress = vi.fn()
    render(<Button label="Save" onPress={onPress} />)
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect(onPress).toHaveBeenCalledOnce()
    cleanup()
    const blocked = vi.fn()
    render(<Button label="Save" isDisabled onPress={blocked} />)
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect(blocked).not.toHaveBeenCalled()
  })

  it("TextField reports changes and links its error message", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<TextField label="Password" message={{ tone: "error", text: "At least 12 characters" }} onChange={onChange} />)
    const input = screen.getByRole("textbox", { name: "Password" })
    expect(input.getAttribute("aria-invalid")).toBe("true")
    expect(input.getAttribute("aria-describedby")).toBeTruthy()
    await user.type(input, "abc")
    expect(onChange).toHaveBeenLastCalledWith("abc")
  })

  it("TextField end action has its own name and runs its handler without stealing the value", async () => {
    const user = userEvent.setup()
    const onEndAction = vi.fn()
    render(
      <TextField
        label="Password"
        iconStart="lock"
        endAction={{ icon: "eye", label: "Show password" }}
        onEndAction={onEndAction}
      />,
    )
    await user.type(screen.getByLabelText("Password"), "secret")
    await user.click(screen.getByRole("button", { name: "Show password" }))
    expect(onEndAction).toHaveBeenCalledOnce()
    expect((screen.getByLabelText("Password") as HTMLInputElement).value).toBe("secret")
  })

  it("Button renders iconStart before and iconEnd after the label, both hidden from screen readers", () => {
    render(<Button label="Open" iconStart="folder" iconEnd="external-link" />)
    const button = screen.getByRole("button", { name: "Open" })
    const svgs = button.querySelectorAll("svg")
    expect(svgs).toHaveLength(2)
    for (const svg of svgs) expect(svg.getAttribute("aria-hidden")).toBe("true")
    expect(button.firstElementChild?.tagName.toLowerCase()).toBe("svg")
    expect(button.lastElementChild?.tagName.toLowerCase()).toBe("svg")
  })

  it("DialogTrigger opens, Escape closes, and focus returns to the button", async () => {
    const user = userEvent.setup()
    render(
      <DialogTrigger>
        <Button label="Open settings" />
        <Dialog title="Settings" />
      </DialogTrigger>,
    )
    const trigger = screen.getByRole("button", { name: "Open settings" })
    await user.click(trigger)
    expect(screen.getByRole("dialog", { name: "Settings" })).toBeTruthy()
    await user.keyboard("{Escape}")
    expect(screen.queryByRole("dialog")).toBeNull()
    await waitFor(() => expect(document.activeElement).toBe(trigger))
  })

  it("an action button runs its handler and closes the dialog", async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(
      <DialogTrigger defaultOpen>
        <Button label="Delete file" />
        <Dialog title="Delete file?" actions={<Button label="Delete" variant="danger" onPress={onDelete} />} />
      </DialogTrigger>,
    )
    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(onDelete).toHaveBeenCalledOnce()
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("a non-dismissable dialog ignores Escape", async () => {
    const user = userEvent.setup()
    render(
      <DialogTrigger defaultOpen>
        <Button label="Open" />
        <Dialog title="Accept terms" isDismissable={false} />
      </DialogTrigger>,
    )
    await user.keyboard("{Escape}")
    expect(screen.getByRole("dialog", { name: "Accept terms" })).toBeTruthy()
  })
})

describe("screen specs", () => {
  it("renders the example account settings screen from JSON", async () => {
    const spec = JSON.parse(readFileSync(join(__dirname, "../../../examples/screens/account-settings.json"), "utf8"))
    render(<>{renderSpec(spec.root)}</>)
    expect(screen.getByRole("heading", { name: "Account settings", level: 1 })).toBeTruthy()
    expect(screen.getByRole("textbox", { name: "Email" })).toBeTruthy()
    expect(await axeViolations()).toEqual([])
  })

  const screensDir = join(__dirname, "../../../examples/screens")
  it.each(readdirSync(screensDir).filter((f) => f.endsWith(".json")))("%s renders and loads with no axe violations", async (file) => {
    const spec = JSON.parse(readFileSync(join(screensDir, file), "utf8"))
    const { unmount } = render(<>{renderSpec(spec.root)}</>)
    expect(await axeViolations()).toEqual([])
    expect(missingClasses()).toEqual([])
    unmount()
    render(<>{renderSpec(spec.root, { loading: true })}</>)
    expect(screen.getByRole("status")).toBeTruthy()
    expect(await axeViolations()).toEqual([])
  })

  it("composes the project detail page: one h1, sections switching in place, and a sortable files table", async () => {
    const user = userEvent.setup()
    const spec = JSON.parse(readFileSync(join(screensDir, "project-detail.json"), "utf8"))
    render(<>{renderSpec(spec.root)}</>)
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["kaayo redesign"])
    expect(screen.getByRole("list", { name: "Recent activity" })).toBeTruthy()
    await user.click(screen.getByRole("tab", { name: /Files/ }))
    expect(screen.getByRole("grid", { name: "Files" })).toBeTruthy()
    expect(screen.queryByRole("list", { name: "Recent activity" })).toBeNull()
  })
})

describe("icon style", () => {
  it("draws every icon in the theme's style, and IconStyle switches it", () => {
    const svg = (node: ReactElement) => {
      const { container, unmount } = render(node)
      const html = container.querySelector("svg")!.innerHTML
      unmount()
      return html
    }
    const base = svg(<Icon name="heart" />)
    expect(base).toBe(svg(<IconStyle weight={defaultIconWeight}><Icon name="heart" /></IconStyle>))
    expect(base).not.toBe(svg(<IconStyle weight="thin"><Icon name="heart" /></IconStyle>))
    expect(defaultIconWeight).toBe("regular")
  })

  it("draws the more dots bold under fill, where the fill glyph is a solid pill", () => {
    const svg = (node: ReactElement) => {
      const { container, unmount } = render(node)
      const html = container.querySelector("svg")!.innerHTML
      unmount()
      return html
    }
    for (const name of ["more-horizontal", "more-vertical"] as const) {
      expect(svg(<IconStyle weight="fill"><Icon name={name} /></IconStyle>)).toBe(svg(<IconStyle weight="bold"><Icon name={name} /></IconStyle>))
    }
  })
})

describe("phone widths", () => {
  it("keeps a check control's hidden input inside the control, so it can't widen a scrolling parent", () => {
    render(
      <>
        <Checkbox label="Remember" />
        <Switch label="Sync" />
        <RadioGroup label="Plan" options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />
      </>,
    )
    for (const input of document.querySelectorAll("input")) {
      expect(input.closest("label")!.className).toMatch(/\brelative\b/)
    }
  })

  it("lets progress steps give up their labels on a narrow row, never the current one's", () => {
    render(<Tabs label="Checkout" variant="progress" defaultValue="pay" tabs={[{ id: "cart", label: "Cart", isComplete: true }, { id: "pay", label: "Payment" }]} />)
    expect(screen.getByRole("tablist").className).toMatch(/\bstep-list\b/)
    expect(screen.getByRole("tab", { name: /Cart/ }).querySelector(".step-label")).not.toBeNull()
  })

  it("lets the index tray scroll when its tabs outgrow the row", () => {
    render(<Tabs label="Inbox" variant="index" tabs={[{ id: "all", label: "All" }, { id: "open", label: "Open" }]} />)
    expect(screen.getByRole("tablist").className).toMatch(/\bmax-w-full\b.*\boverflow-x-auto\b/)
  })
})

describe("loading ghosts", () => {
  it("draws a whole screen as ghosts in real layout, announced once as loading", async () => {
    const spec = JSON.parse(readFileSync(join(__dirname, "../../../examples/screens/account-settings.json"), "utf8"))
    const { container } = render(<>{renderSpec(spec.root, { loading: true })}</>)
    const status = screen.getByRole("status")
    expect(status.querySelector(".sr-only")?.textContent).toBe("Loading")
    expect(status.lastElementChild!.getAttribute("aria-hidden"), "ghosts are not read").toBe("true")
    expect(container.querySelectorAll("input, button, a, [tabindex]").length).toBe(0)
    expect(container.querySelector("[data-dna=Surface]"), "layout stays real").not.toBeNull()
    expect(container.querySelectorAll("[data-ghost]").length).toBeGreaterThan(4)
    expect(await axeViolations()).toEqual([])
  })

  for (const [name, contract] of Object.entries(catalog) as Array<[string, Contract]>) {
    it(`${name} examples render as ghosts with nothing focusable`, () => {
      for (const ex of contract.examples) {
        const { container, unmount } = render(<>{renderSpec(caseNode(name, ex), { loading: true })}</>)
        expect(container.querySelectorAll("input, textarea, button, a, [tabindex]").length, ex.name).toBe(0)
        unmount()
      }
    })
  }

  it("sizes ghosts from tokens at generic widths, leaving out help text", () => {
    const { container } = render(<Ghost type="TextField" props={{ label: "Email", description: "We never share it" }} />)
    const box = container.querySelector("[data-ghost=box]") as HTMLElement
    expect(box.style.height).toBe("calc(var(--dna-size-control-md) * 1)")
    const lines = container.querySelectorAll("[data-ghost=text]")
    expect(lines.length, "the label only; the description is left out").toBe(1)
    expect((lines[0]!.querySelector("[style]") as HTMLElement).style.width).toBe("12ch")
  })

  it("draws structure for real and overlays and statuses as nothing", () => {
    const { container } = render(
      <>
        <Ghost type="Kbd" props={{ keys: ["cmd", "K"] }} />
        <Ghost type="Toast" props={{ title: "Saved" }} />
        <Ghost type="StatusDot" props={{ label: "CI passing", tone: "success" }} />
        <Ghost type="Counter" props={{ value: 3 }} />
      </>,
    )
    expect(container.querySelector("[data-dna=Kbd]")).not.toBeNull()
    expect(container.querySelector("[data-dna=Toast], [data-dna=StatusDot], [data-dna=Counter], [data-ghost]")).toBeNull()
  })
})

describe("content ghosts", () => {
  it("a loading list keeps its box and lines, and each row draws one ghost", () => {
    const list = catalog.List.examples[0]!
    const { container } = render(<>{renderSpec({ type: "List", props: list.props, slots: list.slots! }, { loading: true })}</>)
    expect(container.querySelectorAll("[data-dna=List] > li")).toHaveLength(3)
    expect(container.querySelector("[data-dna=ListItem]"), "rows are ghosts").toBeNull()
    expect(missingClasses()).toEqual([])
  })
})

describe("motion is centralised", () => {
  const dir = join(__dirname, "../src/components")
  const sources = readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), "utf8")] as const)

  it("components animate only through the motion-* utilities", () => {
    for (const [file, src] of sources) {
      expect(src, file).not.toMatch(/\b(transition|duration|ease|animate|delay)-[\w(]/)
    }
  })

  it("every transition and animation in the stylesheet takes its timing from tokens", () => {
    const timings = [...css.matchAll(/(?:transition-duration|transition-timing-function|animation):\s*([^;]+);/g)].map((m) => m[1]!)
    expect(timings.length).toBeGreaterThan(0)
    for (const t of timings) expect(t, t).toMatch(/var\(--dna-(duration|easing|motion-spin-period)\b/)
  })

  it("pressable controls and overlays opt in", () => {
    render(<Button label="Save" />)
    expect(screen.getByRole("button", { name: "Save" }).className).toContain("motion-press")
  })
})

describe("overlay preset", () => {
  it("every dialog sits on a blurred, dimmed backdrop drawn from tokens", async () => {
    const user = userEvent.setup()
    render(
      <DialogTrigger>
        <Button label="Open" />
        <Dialog title="Settings" />
      </DialogTrigger>,
    )
    await user.click(screen.getByRole("button", { name: "Open" }))
    const overlay = screen.getByRole("dialog").closest(".backdrop-blur-overlay")
    expect(overlay, "overlay carries the blur preset").not.toBeNull()
    expect(overlay!.className).toContain("bg-overlay-scrim")
    expect(css).toMatch(/blur\(var\(--dna-blur-overlay\)\)/)
    expect(missingClasses()).toEqual([])
  })
})

describe("scoped themes", () => {
  it("utilities read DNA variables directly, so a theme scoped to an element restyles everything inside it", () => {
    expect(css.match(/var\(--(color|radius|font|spacing|shadow|text|ease|blur)-[a-z0-9-]+\)/g) ?? []).toEqual([])
  })
})

describe("strokes", () => {
  it("a stroked control has one edge in every state: no outer outline, focus thickens the stroke inward", () => {
    const block = css.slice(css.indexOf(".stroke-control {"), css.indexOf(".stroke-control {") + 1500)
    expect(block).toMatch(/outline:\s*none/)
    expect(block).toMatch(/inset 0 0 0 var\(--dna-stroke-focus-extra\) var\(--dna-color-border-focus\)/)
    expect(block).toMatch(/border-width:\s*var\(--dna-border-width-default\)/)
    expect(block).not.toMatch(/outline-offset/)
  })

  it("buttons use exactly one focus treatment", () => {
    for (const variant of ["primary", "secondary", "tertiary", "danger"] as const) {
      cleanup()
      render(<Button label="Go" variant={variant} />)
      const cls = screen.getByRole("button", { name: "Go" }).className
      const treatments = ["stroke-control", "focus-edge", "fill-accent"].filter((t) => cls.includes(t))
      expect(treatments, variant).toHaveLength(1)
    }
  })
})

describe("Text truncation", () => {
  it("middle truncation keeps the whole text for screen readers and copy, and always shows the tail", () => {
    const text = "prototype/milestone-1-with-a-long-name"
    render(<Text truncate="middle">{text}</Text>)
    const el = document.querySelector('[data-dna="Text"]')!
    expect(el.textContent).toBe(text)
    const [head, tail] = [...el.children] as HTMLElement[]
    expect(head!.className).toContain("truncate")
    expect(tail!.className).toContain("shrink-0")
    expect(text.endsWith(tail!.textContent!)).toBe(true)
  })
})

describe("class conflicts", () => {
  it("no element gets two classes for the same property (classes are not merged)", () => {
    for (const [name, contract] of Object.entries(catalog) as Array<[string, Contract]>) {
      for (const ex of contract.examples) {
        cleanup()
        render(<>{renderSpec(caseNode(name, ex))}</>)
        for (const el of document.querySelectorAll("[class]")) {
          const plain = [...el.classList].filter((c) => !c.includes(":"))
          for (const prefix of ["px-", "py-", "w-", "h-", "gap-", "rounded-"]) {
            const hits = plain.filter((c) => c.startsWith(prefix))
            expect(hits, `${name}/${ex.name}: ${hits.join(" ")}`).toHaveLength(Math.min(hits.length, 1))
          }
        }
      }
    }
  })
})

describe("RosterGrid", () => {
  const props = {
    label: "Roster",
    startDate: "2026-12-01",
    days: 10,
    rows: [
      { id: "a", name: "Ana", cells: [{ code: "M" }, { code: "N", kind: "night" as const, state: "conflict" as const, note: "Short rest" }] },
      { id: "b", name: "Jordi", cells: [{ code: "B", kind: "leave" as const }] },
    ],
    coverage: [{ id: "m", label: "Morning", required: [2, 2], assigned: [1, 2] }],
    legend: [{ code: "M", label: "Morning" }],
  }

  it("is one tab stop and moves by arrow, Home/End and Page Down", async () => {
    render(<RosterGrid {...props} />)
    const cells = screen.getAllByRole("gridcell")
    expect(cells.filter((c) => c.tabIndex === 0)).toHaveLength(1)
    const user = userEvent.setup()
    await user.tab()
    expect(document.activeElement).toBe(cells[0])
    await user.keyboard("{ArrowRight}")
    expect(document.activeElement?.textContent).toContain("Night, Conflict, Short rest")
    await user.keyboard("{ArrowDown}")
    expect(document.activeElement).toBe(cells[11])
    await user.keyboard("{End}")
    expect(document.activeElement).toBe(cells[19])
    await user.keyboard("{Control>}{Home}{/Control}")
    expect(document.activeElement).toBe(cells[0])
    await user.keyboard("{PageDown}")
    expect(document.activeElement).toBe(cells[7])
    expect(cells.filter((c) => c.tabIndex === 0)).toHaveLength(1)
  })

  it("selects with Space and press, opens with Enter, and reports dates", async () => {
    const onSelectionChange = vi.fn()
    const onCellAction = vi.fn()
    render(<RosterGrid {...props} selectionMode="multiple" onSelectionChange={onSelectionChange} onCellAction={onCellAction} />)
    const user = userEvent.setup()
    await user.tab()
    await user.keyboard(" ")
    expect(onSelectionChange).toHaveBeenLastCalledWith([{ rowId: "a", date: "2026-12-01" }])
    await user.click(screen.getAllByRole("gridcell")[11]!)
    expect(onSelectionChange).toHaveBeenLastCalledWith([{ rowId: "a", date: "2026-12-01" }, { rowId: "b", date: "2026-12-02" }])
    expect(screen.getAllByRole("gridcell").filter((c) => c.getAttribute("aria-selected") === "true")).toHaveLength(2)
    await user.keyboard("{Enter}")
    expect(onCellAction).toHaveBeenCalledWith({ rowId: "b", date: "2026-12-02" })
  })

  it("reads coverage as assigned of required, marks the short day, and explains codes and states", () => {
    render(<RosterGrid {...props} />)
    const short = screen.getByText("1 of 2, 1 short").closest("td")!
    expect(short.dataset.state).toBe("gap")
    expect(short.getAttribute("aria-readonly")).toBe("true")
    const legend = screen.getByRole("list", { name: "Legend" })
    expect(legend.textContent).toContain("Morning")
    expect(legend.textContent).toContain("Gap")
    expect(legend.textContent).toContain("Conflict")
  })
})

describe("charts", () => {
  it("BarChart reads a table and marks short bars", () => {
    render(<BarChart label="Nights" unit="nurses" target={3} bars={[{ label: "1", value: 3 }, { label: "2", value: 1 }]} />)
    expect(screen.getByRole("figure", { name: "Nights" })).toBeTruthy()
    expect(screen.getByText("1 nurses, 2 short")).toBeTruthy()
    expect(document.querySelectorAll(".bar-chart-bar[data-short]")).toHaveLength(1)
  })

  it("Sparkline is an image named by its label and described by its range", () => {
    render(<Sparkline label="Coverage" values={[90, 100, 80]} target={95} />)
    const img = screen.getByRole("img", { name: "Coverage" })
    expect(document.getElementById(img.getAttribute("aria-describedby")!)?.textContent).toBe("From 90 to 80, lowest 80, highest 100, target 95")
  })
})

describe("overlays", () => {
  it("Drawer inline closes from its button; overlay opens from its trigger", async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(<Drawer title="Incident" onClose={onClose}>Body</Drawer>)
    expect(screen.getByRole("complementary", { name: "Incident" })).toBeTruthy()
    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(onClose).toHaveBeenCalledTimes(1)
    cleanup()
    render(<Drawer title="Filters" mode="overlay" trigger={<Button label="Filters" />}>Body</Drawer>)
    expect(screen.queryByRole("dialog")).toBeNull()
    await user.click(screen.getByRole("button", { name: "Filters" }))
    expect(screen.getByRole("dialog", { name: "Filters" })).toBeTruthy()
  })

  it("DatePicker opens a calendar and reports the picked day", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<DatePicker label="Start" defaultValue="2026-12-03" onChange={onChange} />)
    await user.click(screen.getByRole("button", { name: /Calendar|Open calendar/ }))
    const dialog = await screen.findByRole("dialog")
    await user.click(within(dialog).getByRole("button", { name: /December 9, 2026|9 December 2026/ }))
    expect(onChange).toHaveBeenCalledWith("2026-12-09")
  })
})

describe("CanvasNode", () => {
  it("is an article named by its title with links that open in a new tab", () => {
    render(<CanvasNode title="Report an absence" eyebrow="Moment 1" links={[{ label: "Open", href: "/p" }]} isSelected />)
    const node = screen.getByRole("article", { name: "Report an absence" })
    expect(node.dataset.selected).toBe("")
    expect(screen.getByRole("link", { name: "Open (opens in a new tab)" }).getAttribute("target")).toBe("_blank")
    expect(node.textContent).toContain("Screen: Moment 1")
  })
})
