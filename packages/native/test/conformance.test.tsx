/**
 * Native conformance suite: the same contract examples as @dna/web's suite,
 * checked against React Native's accessibility model. Web roles map to their
 * native equivalents; a dialog is found by its heading, since React Native has
 * no dialog role.
 */
import { catalog, WEB_ONLY, type Contract, type ExampleNode } from "@dna/contracts"

/** Web-only contracts have no native renderer yet. */
const nativeCatalog = Object.fromEntries(Object.entries(catalog).filter(([name]) => !(WEB_ONLY as readonly string[]).includes(name)))
import { fireEvent, render, screen } from "@testing-library/react-native"
import { nativeTheme } from "@dna/tokens/native"
import { act } from "react"
import { AppShell, AssistantPanel, CommandPalette, Popover, SearchBar, Sidebar, TopNav, Button, Card, Table, Checkbox, List, ListItem, Counter, Menu, PageHeader, Tabs, Toast, ToastRegion, Tooltip, showToast, Dialog, DialogTrigger, Divider, Grid, Kbd, Metric, RadioGroup, Select, Ghost, Switch, Text, TextArea, TextField, components, renderSpec } from "../src/index.ts"

function caseNode(name: string, ex: { props: unknown; slots?: ExampleNode["slots"] }): ExampleNode {
  const node: ExampleNode = { type: name, props: ex.props as Record<string, unknown>, ...(ex.slots && { slots: ex.slots }) }
  // A popover's panel, which carries its role, shows only when open.
  if (name === "Popover" || name === "CommandPalette") return { ...node, props: { ...node.props, defaultOpen: true } }
  if (name !== "Dialog") return node
  return { type: "DialogTrigger", props: { defaultOpen: true }, slots: { default: [{ type: "Button", props: { label: "Open" } }, node] } }
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

function findByContract(role: string, name: string) {
  switch (role) {
    case "button":
      // A Select's trigger reads its label, then its value: "Region, Europe".
      return screen.getByRole("button", { name: new RegExp(`^${escape(name)}(, .+)?$`) })
    case "img":
      return screen.getByRole("img", { name })
    case "progressbar":
      return screen.getByRole("progressbar", { name })
    case "checkbox":
      return screen.getByRole("checkbox", { name })
    case "switch":
      return screen.getByRole("switch", { name })
    case "radiogroup": {
      // A group stays a container (not one accessible element), so its radios stay reachable one by one.
      const group = screen.getByTestId("dna:RadioGroup")
      return group.props.role === "radiogroup" && group.props.accessibilityLabel === name ? group : null
    }
    case "link":
      // External links add "opens in your browser" after the label.
      return screen.getByRole("link", { name: new RegExp(`^${escape(name)}(, opens in your browser)?$`) })
    case "textbox":
      return screen.getByLabelText(name)
    case "searchbox":
      return screen.getByRole("searchbox", { name })
    case "grid": {
      // Columns do not fit a phone, so a table is a list of row blocks named by the table's label.
      const table = screen.getByTestId("dna:Table")
      return table.props.accessibilityLabel === name ? table : null
    }
    case "list": {
      // A source list carries its role and label itself, like a List.
      if (screen.queryByTestId("dna:Sources")) {
        const sources = screen.getByTestId("dna:Sources")
        return sources.props.role === "list" && sources.props.accessibilityLabel === name ? sources : null
      }
      // A list is a container, so RNTL's getByRole does not find it; the List carries its role and label itself.
      const list = screen.getByTestId("dna:List")
      return list.props.role === "list" && list.props.accessibilityLabel === name ? list : null
    }
    case "tablist": {
      // Like a radio group, the list stays a container so each tab stays reachable.
      const list = screen.getByTestId("dna:TabList")
      return list.props.role === "tablist" && list.props.accessibilityLabel === name ? list : null
    }
    case "region": {
      // A section (or an agent inbox) is a container named by its heading, found like a list.
      const region = screen.getByTestId(/^dna:(Section|AgentRuns)$/)
      return region.props.role === "region" && region.props.accessibilityLabel === name ? region : null
    }
    case "navigation": {
      // A navigation is a container of links, found like a list; an AppShell example holds both kinds.
      const navs = screen.getAllByTestId(/^dna:(Sidebar|TopNav)$/)
      return navs.find((n) => n.props.role === "navigation" && n.props.accessibilityLabel === name) ?? null
    }
    case "dialog":
      // A popover's panel has no heading; it carries the dialog role and its label itself.
      if (screen.queryByTestId("dna:PopoverPanel")) {
        const panel = screen.getByTestId("dna:PopoverPanel")
        return panel.props.role === "dialog" && panel.props.accessibilityLabel === name ? panel : null
      }
      if (screen.queryByTestId("dna:CommandPalette")) {
        const palette = screen.getByTestId("dna:CommandPalette")
        return palette.props.role === "dialog" && palette.props.accessibilityLabel === name ? palette : null
      }
      return screen.getByRole("heading", { name })
    case "complementary": {
      // A docked panel is a container named by its title, found like a list.
      const panel = screen.getByTestId("dna:AssistantPanel")
      return panel.props.role === "complementary" && panel.props.accessibilityLabel === name ? panel : null
    }
    case "status":
      return screen.getByRole("status", { name })
    case "meter": {
      // RNTL's getByRole doesn't know meter; the meter carries its role, label and value itself.
      const nodes = screen.getAllByTestId(/^dna:/)
      return nodes.find((n) => n.props.role === "meter" && n.props.accessibilityLabel === name) ?? null
    }
    case "group":
    case "log": {
      // Containers named by their label, found like a list: a suggestion group, a conversation's transcript.
      const nodes = screen.getAllByTestId(/^dna:/, { includeHiddenElements: true })
      return nodes.find((n) => n.props.role === role && n.props.accessibilityLabel === name) ?? null
    }
    default:
      throw new Error(`No native mapping for role "${role}"`)
  }
}

describe("every catalog entry has a native component", () => {
  it.each(Object.keys(nativeCatalog))("%s", (name) => {
    expect(typeof components[name as keyof typeof components]).toBe("function")
  })
})

for (const [name, contract] of Object.entries(nativeCatalog) as Array<[string, Contract]>) {
  describe(`${name} conformance`, () => {
    for (const ex of contract.examples) {
      it(`example "${ex.name}" renders and meets its a11y contract`, async () => {
        await render(<>{renderSpec(caseNode(name, ex))}</>)
        const root = name === "DialogTrigger" ? "Button" : name
        expect(screen.getAllByTestId(`dna:${root}`, { includeHiddenElements: true }).length).toBeGreaterThan(0)

        const { role, accessibleName } = contract.a11y
        // Parsed, so defaults such as a Spinner's "Loading" label count.
        const exampleProps = contract.props.parse(ex.props) as Record<string, unknown>
        const labelled = accessibleName === "required" || (accessibleName === "optional" && exampleProps.label)
        if (role && labelled) expect(findByContract(role, String(exampleProps.label ?? exampleProps.title ?? exampleProps.name))).toBeTruthy()
        if (role === "img" && !labelled) expect(screen.queryByRole("img")).toBeNull()
      })
    }
  })
}

describe("navigation", () => {
  const items = [
    { id: "home", label: "Home", icon: "home" as const, href: "#home" },
    { id: "inbox", label: "Inbox", icon: "mail" as const, href: "#inbox", count: 3 },
  ]
  const groups = [
    { items },
    { label: "Studio", items: [{ id: "team", label: "Team", icon: "users" as const, href: "#team", badge: "New" }, { id: "storage", label: "Storage", icon: "database" as const, items: [{ id: "files", label: "Files", href: "#files" }] }] },
  ]

  it("a sidebar marks the current item selected, reads counts and tags, and routes picks", async () => {
    const onNavigate = jest.fn()
    await render(<Sidebar groups={groups} current="inbox" onNavigate={onNavigate} />)
    expect(screen.getByRole("link", { name: "Inbox, 3" }).props.accessibilityState.selected).toBe(true)
    expect(screen.getByRole("link", { name: "Home" }).props.accessibilityState.selected).toBe(false)
    await fireEvent.press(screen.getByRole("link", { name: "Team, New" }))
    expect(onNavigate).toHaveBeenLastCalledWith("team")
  })

  it("a section opens its pages; collapsed, the rail keeps names and a section opens the sidebar on it", async () => {
    await render(<Sidebar groups={groups} search={<SearchBar label="Quick search" />} />)
    expect(screen.queryByRole("link", { name: "Files" })).toBeNull()
    await fireEvent.press(screen.getByRole("button", { name: "Storage" }))
    expect(screen.getByRole("link", { name: "Files" })).toBeTruthy()
    await fireEvent.press(screen.getByRole("button", { name: "Collapse sidebar" }))
    expect(screen.queryByRole("link", { name: "Files" })).toBeNull()
    expect(screen.getByRole("link", { name: "Inbox, 3" })).toBeTruthy()
    expect(screen.queryByText("Inbox")).toBeNull()
    expect(screen.queryByRole("searchbox")).toBeNull()
    await fireEvent.press(screen.getByRole("button", { name: "Storage" }))
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Files" })).toBeTruthy()
  })

  it("with rememberAs and a storage, a later visit starts as the user left it", async () => {
    const saved = new Map<string, string>()
    const storage = { getItem: async (k: string) => saved.get(k) ?? null, setItem: async (k: string, v: string) => void saved.set(k, v) }
    const first = await render(<Sidebar groups={groups} rememberAs="main" storage={storage} />)
    await fireEvent.press(screen.getByRole("button", { name: "Collapse sidebar" }))
    expect(saved.get("dna.sidebar.main")).toBe("collapsed")
    await first.unmount()
    await render(<Sidebar groups={groups} rememberAs="main" storage={storage} />)
    expect(await screen.findByRole("button", { name: "Expand sidebar" })).toBeTruthy()
  })

  it("collapsed, a long press on an icon shows its label beside the rail for a moment", async () => {
    jest.useFakeTimers()
    await render(<Sidebar groups={groups} defaultCollapsed />)
    expect(screen.queryByTestId("dna:SidebarTip")).toBeNull()
    await fireEvent(screen.getByRole("link", { name: "Inbox, 3" }), "longPress", { nativeEvent: { pageX: 20, pageY: 120, locationX: 8, locationY: 9 } })
    const tip = screen.getByTestId("dna:SidebarTip", { includeHiddenElements: true })
    expect(tip.props.style.left).toBe(12 + nativeTheme.navSize.md + nativeTheme.space.sm)
    expect(screen.getByText("Inbox", { includeHiddenElements: true })).toBeTruthy()
    await act(() => jest.advanceTimersByTime(1600))
    expect(screen.queryByTestId("dna:SidebarTip", { includeHiddenElements: true })).toBeNull()
    jest.useRealTimers()
  })

  it("a top bar moves its links to a scrolling row below the medium size class", async () => {
    await render(<TopNav brand={{ name: "kaayo", href: "#home", icon: "dna" }} items={items} current="home" />)
    expect(screen.getByRole("link", { name: "kaayo" })).toBeTruthy()
    expect(screen.queryByTestId("dna:TopNavItems")).toBeNull()
    await fireEvent(screen.getByTestId("dna:TopNav"), "layout", { nativeEvent: { layout: { width: nativeTheme.breakpoint.medium - 1, height: 58 } } })
    expect(screen.getByTestId("dna:TopNavItems")).toBeTruthy()
    expect(screen.getByRole("link", { name: "Home" })).toBeTruthy()
  })

  it("a narrow shell opens the sidebar as a drawer; a wide one keeps it beside the screen", async () => {
    await render(
      <AppShell header={<TopNav title="Dashboard" />} sidebar={<Sidebar groups={[{ items }]} current="home" onNavigate={() => {}} />}>
        <Text>Screen</Text>
      </AppShell>,
    )
    expect(screen.queryByTestId("dna:AppShellSidebar")).toBeNull()
    expect(screen.queryByRole("link", { name: "Inbox, 3" })).toBeNull()
    await fireEvent.press(screen.getByRole("button", { name: "Open navigation" }))
    expect(screen.getByTestId("dna:AppShellDrawer").props.visible).toBe(true)
    // In the drawer the sidebar is always open, so it has no collapse button.
    expect(screen.queryByRole("button", { name: "Collapse sidebar" })).toBeNull()
    await fireEvent.press(screen.getByRole("link", { name: "Inbox, 3" }))
    expect(screen.queryByRole("link", { name: "Inbox, 3" })).toBeNull()
    await fireEvent.press(screen.getByRole("button", { name: "Open navigation" }))
    await fireEvent.press(screen.getByRole("button", { name: "Close navigation" }))
    expect(screen.queryByRole("link", { name: "Inbox, 3" })).toBeNull()
    await fireEvent(screen.getByTestId("dna:AppShell"), "layout", { nativeEvent: { layout: { width: nativeTheme.breakpoint.expanded, height: 800 } } })
    expect(screen.getByTestId("dna:AppShellSidebar")).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Open navigation" })).toBeNull()
  })

  it("opens the assistant from the top bar: a sheet when narrow, docked beside the screen when wide", async () => {
    await render(
      <AppShell header={<TopNav title="Dashboard" />} assistant={<AssistantPanel title="Ask DNA"><Text>Chat</Text></AssistantPanel>}>
        <Text>Screen</Text>
      </AppShell>,
    )
    const toggle = () => screen.getByRole("togglebutton", { name: "Assistant" })
    // A closed Modal leaves the tree.
    const sheetOpen = () => screen.queryByTestId("dna:AppShellAssistantSheet")?.props.visible === true
    expect(toggle().props.accessibilityState.checked).toBe(false)
    expect(sheetOpen()).toBe(false)
    await fireEvent.press(toggle())
    expect(toggle().props.accessibilityState.checked).toBe(true)
    expect(sheetOpen()).toBe(true)
    await fireEvent.press(screen.getByRole("button", { name: "Close Ask DNA" }))
    expect(sheetOpen()).toBe(false)
    await fireEvent(screen.getByTestId("dna:AppShell"), "layout", { nativeEvent: { layout: { width: nativeTheme.breakpoint.expanded, height: 800 } } })
    await fireEvent.press(toggle())
    expect(screen.getByTestId("dna:AppShellAssistant")).toBeTruthy()
    expect(sheetOpen()).toBe(false)
  })
})

describe("Popover", () => {
  const options = [
    { id: "miguel", label: "Miguel Ferreira" },
    { id: "atlas", label: "Atlas" },
  ]

  it("opens as a sheet on press, filters, checks the current option and picks", async () => {
    const onSelect = jest.fn()
    await render(<Popover label="Switch account" search={{ placeholder: "Search accounts..." }} options={options} selected="miguel" trigger={<Button label="Miguel Ferreira" />} onSelect={onSelect} />)
    await fireEvent.press(screen.getByRole("button", { name: "Miguel Ferreira" }))
    expect(screen.getByRole("menuitem", { name: "Miguel Ferreira" }).props.accessibilityState.checked).toBe(true)
    await fireEvent.changeText(screen.getByRole("searchbox"), "atl")
    expect(screen.queryByRole("menuitem", { name: "Miguel Ferreira" })).toBeNull()
    await fireEvent.press(screen.getByRole("menuitem", { name: "Atlas" }))
    expect(onSelect).toHaveBeenLastCalledWith("atlas")
    expect(screen.queryByTestId("dna:PopoverPanel")).toBeNull()
  })

  it("an action with items shows its submenu in the sheet, with a Back row", async () => {
    const onAction = jest.fn()
    await render(
      <Popover
        label="Project actions"
        actions={[{ id: "rename", label: "Rename" }, { id: "move", label: "Move to", items: [{ id: "move-atlas", label: "Atlas" }] }]}
        trigger={<Button label="Actions" />}
        onAction={onAction}
      />,
    )
    await fireEvent.press(screen.getByRole("button", { name: "Actions" }))
    await fireEvent.press(screen.getByRole("menuitem", { name: "Move to" }))
    expect(onAction).not.toHaveBeenCalled()
    expect(screen.queryByRole("menuitem", { name: "Rename" })).toBeNull()
    await fireEvent.press(screen.getByRole("button", { name: "Back from Move to" }))
    expect(screen.getByRole("menuitem", { name: "Rename" })).toBeTruthy()
    await fireEvent.press(screen.getByRole("menuitem", { name: "Move to" }))
    await fireEvent.press(screen.getByRole("menuitem", { name: "Atlas" }))
    expect(onAction).toHaveBeenLastCalledWith("move-atlas")
  })

  it("as a context menu or rich tooltip, a long press opens it", async () => {
    await render(<Popover label="Project actions" openOn="context" actions={[{ id: "rename", label: "Rename" }]} trigger={<Button label="kaayo" />} />)
    await fireEvent(screen.getByRole("button", { name: "kaayo" }), "longPress")
    expect(screen.getByRole("menuitem", { name: "Rename" })).toBeTruthy()
  })
})

describe("CommandPalette", () => {
  const groups = [
    { label: "Pages", items: [{ id: "invoices", label: "Invoices", href: "#invoices", keywords: ["billing"] }, { id: "projects", label: "Projects", href: "#projects" }] },
    { label: "Actions", items: [{ id: "new", label: "New project" }] },
  ]

  it("opens full screen from its SearchBar, filters by label and keyword, and runs a command", async () => {
    const onRun = jest.fn()
    const onNavigate = jest.fn()
    await render(<CommandPalette groups={groups} trigger={<SearchBar label="Quick search" />} onRun={onRun} onNavigate={onNavigate} />)
    expect(screen.queryByRole("searchbox", { name: "Quick search" })).toBeNull()
    await fireEvent.press(screen.getByRole("button", { name: "Quick search" }))
    await fireEvent.changeText(screen.getByRole("searchbox"), "bill")
    expect(screen.queryByRole("menuitem", { name: "Projects" })).toBeNull()
    await fireEvent.press(screen.getByRole("menuitem", { name: "Invoices" }))
    expect(onNavigate).toHaveBeenLastCalledWith("invoices")
    await fireEvent.press(screen.getByRole("button", { name: "Quick search" }))
    await fireEvent.press(screen.getByRole("menuitem", { name: "New project" }))
    expect(onRun).toHaveBeenLastCalledWith("new")
  })
})

describe("Divider", () => {
  it("is a 1px separator, and hidden from screen readers when decorative", async () => {
    await render(<><Divider /><Divider orientation="vertical" /><Divider decorative /></>)
    const [across, down, decorative] = screen.getAllByTestId("dna:Divider", { includeHiddenElements: true })
    expect(across?.props.role).toBe("separator")
    expect(across?.props.style.height).toBe(1)
    expect(down?.props.style.width).toBe(1)
    expect(decorative?.props.role).toBeUndefined()
    expect(decorative?.props.accessibilityElementsHidden).toBe(true)
  })

  it("draws patterns along its measured length; wave and zigzag take six stroke widths", async () => {
    await render(<><Divider pattern="wave" /><Divider pattern="dotted" orientation="vertical" /></>)
    const [wave, dotted] = screen.getAllByTestId("dna:Divider")
    expect(wave!.props.style.height).toBe(6)
    expect(dotted!.props.style.width).toBe(1)
    await fireEvent(wave!, "layout", { nativeEvent: { layout: { width: 120, height: 6 } } })
    await fireEvent(dotted!, "layout", { nativeEvent: { layout: { width: 1, height: 10 } } })
    const html = JSON.stringify(screen.toJSON())
    expect(html).toMatch(/"d":"M0 3C/)
    expect(html.match(/"width":1,"height":1/g)?.length ?? 0).toBeGreaterThanOrEqual(5)
  })
})

describe("pending buttons", () => {
  it("are busy and ignore presses", async () => {
    const onPress = jest.fn()
    await render(<Button label="Saving" isPending onPress={onPress} />)
    const button = screen.getByRole("button", { name: "Saving" })
    expect(button.props.accessibilityState.busy).toBe(true)
    await fireEvent.press(button)
    expect(onPress).not.toHaveBeenCalled()
  })
})

describe("Menu", () => {
  it("opens a sheet of actions, runs one and closes", async () => {
    const onAction = jest.fn()
    await render(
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
    await fireEvent.press(screen.getByRole("button", { name: "Actions" }))
    expect(screen.getByRole("menuitem", { name: "Edit, ⌘E" })).toBeTruthy()
    expect(screen.getByRole("menuitem", { name: "Share" }).props.accessibilityState.disabled).toBe(true)
    expect(screen.getAllByTestId("dna:MenuSeparator", { includeHiddenElements: true })).toHaveLength(1)
    expect(screen.getByText("Delete").props.style.color).toBe(nativeTheme.color.light.fg.danger)
    await fireEvent.press(screen.getByRole("menuitem", { name: "Delete" }))
    expect(onAction).toHaveBeenCalledWith("delete")
    expect(screen.queryByRole("menuitem", { name: "Delete" })).toBeNull()
  })
})

describe("Tabs", () => {
  it("selects a tab, shows its panel and skips disabled ones", async () => {
    const onChange = jest.fn()
    const tabs = [
      { id: "overview", label: "Overview" },
      { id: "activity", label: "Activity", count: 12 },
      { id: "archived", label: "Archived", isDisabled: true },
    ]
    await render(
      <Tabs label="Project" tabs={tabs} onChange={onChange}>
        <Text>Overview panel</Text>
        <Text>Activity panel</Text>
        <Text>Archived panel</Text>
      </Tabs>,
    )
    expect(screen.getByText("Overview panel")).toBeTruthy()
    await fireEvent.press(screen.getByRole("tab", { name: "Activity, 12" }))
    expect(onChange).toHaveBeenCalledWith("activity")
    expect(screen.getByText("Activity panel")).toBeTruthy()
    expect(screen.queryByText("Overview panel")).toBeNull()
    await fireEvent.press(screen.getByRole("tab", { name: "Archived" }))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it("progress steps read their number and done state", async () => {
    await render(
      <Tabs label="Checkout" variant="progress" defaultValue="pay" tabs={[{ id: "cart", label: "Cart", isComplete: true }, { id: "pay", label: "Payment" }]} />,
    )
    expect(screen.getByRole("tab", { name: "Cart, step 1, done" })).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Payment, step 2" }).props.accessibilityState.selected).toBe(true)
  })

  it("on a narrow row, steps give up their labels but the current one keeps its own", async () => {
    await render(
      <Tabs label="Checkout" variant="progress" defaultValue="pay" tabs={[{ id: "cart", label: "Cart", isComplete: true }, { id: "pay", label: "Payment" }, { id: "review", label: "Review" }]} />,
    )
    const layout = (width: number) => ({ nativeEvent: { layout: { width, height: 40, x: 0, y: 0 } } })
    await fireEvent(screen.getByTestId("dna:TabList"), "layout", layout(340))
    for (const name of ["Cart, step 1, done", "Payment, step 2", "Review, step 3"]) await fireEvent(screen.getByRole("tab", { name }), "layout", layout(name.startsWith("Payment") ? 190 : 60))
    expect(screen.queryByText("Cart")).toBeNull()
    expect(screen.queryByText("Review")).toBeNull()
    expect(screen.getByText("Payment")).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Review, step 3" })).toBeTruthy()
  })

  it("index tabs sit in a tray and read their count", async () => {
    await render(<Tabs label="Inbox" variant="index" tabs={[{ id: "all", label: "All", icon: "mail" }, { id: "open", label: "Open", count: 4 }]} />)
    expect(screen.getByRole("tab", { name: "Open, 4" })).toBeTruthy()
    expect(screen.getByTestId("dna:TabList").props.style.backgroundColor).toBe(nativeTheme.color.light.bg.neutral)
  })
})

describe("Counter", () => {
  it("caps what it shows but reads the full number and label", async () => {
    await render(<Counter value={120} label="failed checks" />)
    expect(screen.getByLabelText("120 failed checks")).toBeTruthy()
    expect(screen.getByText("99+", { includeHiddenElements: true })).toBeTruthy()
  })
})

describe("Tooltip", () => {
  it("is the button's hint, and a long press shows it", async () => {
    await render(
      <Tooltip text="Copy link">
        <Button label="Copy" iconStart="copy" hideLabel />
      </Tooltip>,
    )
    const button = screen.getByRole("button", { name: "Copy" })
    expect(button.props.accessibilityHint).toBe("Copy link")
    expect(screen.queryByTestId("dna:TooltipBubble", { includeHiddenElements: true })).toBeNull()
    await fireEvent(button, "longPress")
    expect(screen.getByTestId("dna:TooltipBubble", { includeHiddenElements: true })).toBeTruthy()
  })
})

describe("Toast", () => {
  it("says its tone before the title, and danger is an alert", async () => {
    await render(<Toast title="Couldn't upload" tone="danger" />)
    expect(screen.getByLabelText("Error: Couldn't upload")).toBeTruthy()
    expect(screen.getByTestId("dna:Toast").props.role).toBe("alert")
  })

  it("showToast puts a toast in the region; its action runs and closes it", async () => {
    const onAction = jest.fn()
    await render(<ToastRegion />)
    await act(async () => {
      showToast({ title: "Moved to trash", actionLabel: "Undo", onAction })
    })
    expect(screen.getByLabelText("Moved to trash")).toBeTruthy()
    await fireEvent.press(screen.getByRole("button", { name: "Undo" }))
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(screen.queryByLabelText("Moved to trash")).toBeNull()
  })
})

describe("Kbd", () => {
  it("reads the keys spelled out", async () => {
    await render(<Kbd keys={["cmd", "K"]} />)
    expect(screen.getByLabelText("Command K")).toBeTruthy()
    expect(screen.getByText("⌘")).toBeTruthy()
  })
})

describe("Checkbox", () => {
  it("toggles, reports the change and announces mixed when indeterminate", async () => {
    const onChange = jest.fn()
    await render(<><Checkbox label="Remember me" onChange={onChange} /><Checkbox label="All files" isIndeterminate /></>)
    const box = screen.getByRole("checkbox", { name: "Remember me" })
    await fireEvent.press(box)
    expect(onChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole("checkbox", { name: "Remember me" }).props.accessibilityState.checked).toBe(true)
    expect(screen.getByRole("checkbox", { name: "All files" }).props.accessibilityState.checked).toBe("mixed")
  })
})

describe("RadioGroup", () => {
  it("chooses one option at a time and reports its value", async () => {
    const onChange = jest.fn()
    const options = [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }]
    await render(<RadioGroup label="Pick" options={options} defaultValue="a" onChange={onChange} />)
    await fireEvent.press(screen.getByRole("radio", { name: "Beta" }))
    expect(onChange).toHaveBeenCalledWith("b")
    expect(screen.getByRole("radio", { name: "Beta" }).props.accessibilityState.checked).toBe(true)
    expect(screen.getByRole("radio", { name: "Alpha" }).props.accessibilityState.checked).toBe(false)
  })
})

describe("Switch", () => {
  it("turns on and reports it", async () => {
    const onChange = jest.fn()
    await render(<Switch label="Auto-merge" onChange={onChange} />)
    await fireEvent.press(screen.getByRole("switch", { name: "Auto-merge" }))
    expect(onChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole("switch", { name: "Auto-merge" }).props.accessibilityState.checked).toBe(true)
  })
})

describe("Select", () => {
  it("opens a sheet on the overlay preset and picks an option", async () => {
    const onChange = jest.fn()
    const options = [{ value: "eu", label: "Europe" }, { value: "us", label: "United States" }]
    await render(<Select label="Region" options={options} defaultValue="eu" onChange={onChange} />)
    await fireEvent.press(screen.getByRole("button", { name: "Region, Europe" }))
    expect(screen.getByTestId("dna:SelectBackdrop", { includeHiddenElements: true })).toBeTruthy()
    await fireEvent.press(screen.getByRole("radio", { name: "United States" }))
    expect(onChange).toHaveBeenCalledWith("us")
    expect(screen.getByRole("button", { name: "Region, United States" })).toBeTruthy()
  })
})

describe("contracts are enforced at runtime", () => {
  it("rejects props the contract forbids, exactly like the web", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {})
    await expect(render(<Button label="Settings" hideLabel />)).rejects.toThrow(/hideLabel requires iconStart/)
    await expect(render(<Button label="Settings" iconStart="settings" hideLabel variant="tertiary" />)).rejects.toThrow(
      /draws a box/,
    )
    await expect(render(<Button label="" />)).rejects.toThrow(/label/)
  })
})

describe("behaviour", () => {
  it("Button calls onPress, and not when disabled", async () => {
    const onPress = jest.fn()
    await render(<Button label="Save" onPress={onPress} />)
    await fireEvent.press(screen.getByRole("button", { name: "Save" }))
    expect(onPress).toHaveBeenCalledTimes(1)
    const blocked = jest.fn()
    await render(<Button label="Submit" isDisabled onPress={blocked} />)
    await fireEvent.press(screen.getByRole("button", { name: "Submit" }))
    expect(blocked).not.toHaveBeenCalled()
  })

  it("TextField reports changes and announces its error", async () => {
    const onChange = jest.fn()
    await render(<TextField label="Password" type="password" message={{ tone: "error", text: "At least 12 characters" }} onChange={onChange} />)
    await fireEvent.changeText(screen.getByLabelText("Password"), "abc")
    expect(onChange).toHaveBeenLastCalledWith("abc")
    expect(screen.getByRole("alert")).toHaveTextContent("At least 12 characters")
  })

  describe("field messages", () => {
    type M = { tone: "error" | "success" | "info"; text: string }
    const two = [{ value: "a", label: "A" }, { value: "b", label: "B" }]
    const fields: Record<string, (m: M) => React.ReactElement> = {
      TextField: (m) => <TextField label="Field" message={m} description="Hidden by the message" />,
      TextArea: (m) => <TextArea label="Field" message={m} description="Hidden by the message" />,
      Select: (m) => <Select label="Field" message={m} description="Hidden by the message" options={two} />,
      Checkbox: (m) => <Checkbox label="Field" message={m} description="Hidden by the message" />,
      RadioGroup: (m) => <RadioGroup label="Field" message={m} description="Hidden by the message" options={two} />,
    }
    const spoken = { error: "Error: ", success: "Success: ", info: "Info: " } as const
    for (const [name, field] of Object.entries(fields)) {
      for (const tone of ["error", "success", "info"] as const) {
        it(`${name} shows a ${tone} message with its icon before the text, in place of the description`, async () => {
          await render(field({ tone, text: "Message text" }))
          expect(screen.queryByText("Hidden by the message")).toBeNull()
          const line = screen.getByTestId(`dna:Message:${tone}`)
          expect(line.props.accessibilityLabel).toBe(`${spoken[tone]}Message text`)
          expect(line.props.role).toBe(tone === "error" ? "alert" : undefined)
          // Icon first, then the text.
          expect(line.children.length).toBe(2)
          expect(screen.getByText("Message text")).toBeTruthy()
        })
      }
    }
  })

  it("TextField end action has its own name and runs its handler", async () => {
    const onEndAction = jest.fn()
    await render(
      <TextField label="Password" iconStart="lock" endAction={{ icon: "eye", label: "Show password" }} onEndAction={onEndAction} />,
    )
    await fireEvent.press(screen.getByRole("button", { name: "Show password" }))
    expect(onEndAction).toHaveBeenCalledTimes(1)
    expect(screen.getByLabelText("Password")).toBeTruthy()
  })

  it("DialogTrigger opens the dialog and the back gesture closes it", async () => {
    await render(
      <DialogTrigger>
        <Button label="Open settings" />
        <Dialog title="Settings" />
      </DialogTrigger>,
    )
    expect(screen.queryByRole("heading", { name: "Settings" })).toBeNull()
    await fireEvent.press(screen.getByRole("button", { name: "Open settings" }))
    expect(screen.getByRole("heading", { name: "Settings" })).toBeTruthy()
    await fireEvent(screen.getByTestId("dna:DialogModal"), "requestClose")
    expect(screen.queryByRole("heading", { name: "Settings" })).toBeNull()
  })

  it("a dialog always sits on the overlay preset: blurred backdrop plus scrim", async () => {
    await render(
      <DialogTrigger defaultOpen>
        <Button label="Open" />
        <Dialog title="Settings" />
      </DialogTrigger>,
    )
    expect(screen.getByTestId("dna:DialogBackdrop", { includeHiddenElements: true }).props.intensity).toBeGreaterThan(0)
  })

  it("an action button runs its handler and closes the dialog", async () => {
    const onDelete = jest.fn()
    await render(
      <DialogTrigger defaultOpen>
        <Button label="Delete file" />
        <Dialog title="Delete file?" actions={<Button label="Delete" variant="danger" onPress={onDelete} />} />
      </DialogTrigger>,
    )
    await fireEvent.press(screen.getByRole("button", { name: "Delete" }))
    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("heading", { name: "Delete file?" })).toBeNull()
  })

  it("a non-dismissable dialog ignores the back gesture", async () => {
    await render(
      <DialogTrigger defaultOpen>
        <Button label="Open" />
        <Dialog title="Accept terms" isDismissable={false} />
      </DialogTrigger>,
    )
    await fireEvent(screen.getByTestId("dna:DialogModal"), "requestClose")
    expect(screen.getByRole("heading", { name: "Accept terms" })).toBeTruthy()
  })
})

describe("screen specs", () => {
  it("renders the example account settings screen from the same JSON as the web", async () => {
    const spec = require("../../../examples/screens/account-settings.json")
    await render(<>{renderSpec(spec.root)}</>)
    expect(screen.getByRole("heading", { name: "Account settings" })).toBeTruthy()
    expect(screen.getByLabelText("Email")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Save changes" })).toBeTruthy()
  })
})

describe("project detail screen", () => {
  it("renders from the same JSON and switches sections in place", async () => {
    const spec = require("../../../examples/screens/project-detail.json")
    await render(<>{renderSpec(spec.root)}</>)
    expect(screen.getByRole("heading", { name: "kaayo redesign" }).props["aria-level"]).toBe(1)
    expect(screen.getByText("Approved the checkout flow")).toBeTruthy()
    await fireEvent.press(screen.getByRole("tab", { name: "Files, 4" }))
    expect(screen.queryByText("Approved the checkout flow")).toBeNull()
    expect(screen.getByText("Payment states.fig")).toBeTruthy()
  })
})

describe("loading ghosts", () => {
  it("draws the same screen spec as ghosts, announced once as loading, with nothing to press or type in", async () => {
    const spec = require("../../../examples/screens/account-settings.json")
    await render(<>{renderSpec(spec.root, { loading: true })}</>)
    expect(screen.getByLabelText("Loading")).toBeTruthy()
    expect(screen.queryByRole("button", { includeHiddenElements: true })).toBeNull()
    expect(screen.queryByLabelText("Email", { includeHiddenElements: true })).toBeNull()
    expect(screen.getAllByTestId("dna:ghost:box", { includeHiddenElements: true }).length).toBeGreaterThan(2)
    expect(screen.getByTestId("dna:Surface", { includeHiddenElements: true })).toBeTruthy()
  })

  it("sizes a field's ghost box from the control height token", async () => {
    await render(<Ghost type="TextField" props={{ label: "Email" }} />)
    const box = screen.getByTestId("dna:ghost:box", { includeHiddenElements: true })
    const style = Object.assign({}, ...[box.props.style].flat(3).filter(Boolean))
    expect(style.height).toBe(nativeTheme.controlSize.md)
  })

  for (const [name, contract] of Object.entries(nativeCatalog) as Array<[string, Contract]>) {
    it(`${name} examples render as ghosts`, async () => {
      for (const ex of contract.examples) {
        await render(<>{renderSpec(caseNode(name, ex), { loading: true })}</>)
        expect(screen.queryByRole("button", { includeHiddenElements: true })).toBeNull()
      }
    })
  }
})

describe("Text truncation", () => {
  it("middle truncation uses the platform's own middle ellipsis on one line", async () => {
    await render(<Text truncate="middle">prototype/milestone-1-with-a-long-name</Text>)
    const el = screen.getByTestId("dna:Text")
    expect(el.props.numberOfLines).toBe(1)
    expect(el.props.ellipsizeMode).toBe("middle")
  })
})

describe("Metric", () => {
  it("reads as one line: label, value, then the change's direction in words", async () => {
    await render(<Metric label="Revenue" value="€48,200" change={{ label: "+12%", direction: "up", sentiment: "positive" }} />)
    expect(screen.getByLabelText("Revenue, €48,200, up, +12%")).toBeTruthy()
  })
})

describe("Grid", () => {
  it("reflows to two columns below expanded and one below medium, unless fixed", async () => {
    const cells = ["a", "b", "c"].map((c) => <Text key={c}>{c}</Text>)
    await render(<Grid columns={3}>{cells}</Grid>)
    const rowsAt = async (width: number) => {
      await fireEvent(screen.getByTestId("dna:Grid"), "layout", { nativeEvent: { layout: { width, height: 100, x: 0, y: 0 } } })
      return screen.getByTestId("dna:Grid").props.children.length
    }
    expect(screen.getByTestId("dna:Grid").props.children).toHaveLength(1)
    expect(await rowsAt(nativeTheme.breakpoint.expanded - 1)).toBe(2)
    expect(await rowsAt(nativeTheme.breakpoint.medium - 1)).toBe(3)
    expect(await rowsAt(nativeTheme.breakpoint.expanded)).toBe(1)
    // Reflowed to two, the third cell takes the whole last row.
    await rowsAt(nativeTheme.breakpoint.expanded - 1)
    expect(screen.getByTestId("dna:Grid").props.children[1].props.children).toHaveLength(1)
  })

  it("keeps two columns below medium for small cells", async () => {
    await render(<Grid columns={4} compactColumns={2}>{["a", "b", "c", "d"].map((c) => <Text key={c}>{c}</Text>)}</Grid>)
    await fireEvent(screen.getByTestId("dna:Grid"), "layout", { nativeEvent: { layout: { width: 360, height: 100, x: 0, y: 0 } } })
    expect(screen.getByTestId("dna:Grid").props.children).toHaveLength(2)
  })
})

describe("PageHeader", () => {
  it("titles the page, links back and switches sections in place", async () => {
    const back = jest.fn()
    const onSectionChange = jest.fn()
    await render(
      <PageHeader title="kaayo" back={{ label: "Projects", href: "/projects" }} onBack={back} sections={[{ id: "overview", label: "Overview", isDisabled: true }, { id: "activity", label: "Activity" }, { id: "files", label: "Files" }]} onSectionChange={onSectionChange}>
        <Text>Overview panel</Text>
        <Text>Activity panel</Text>
        <Text>Files panel</Text>
      </PageHeader>,
    )
    expect(screen.getByRole("heading", { name: "kaayo" }).props["aria-level"]).toBe(1)
    await fireEvent.press(screen.getByRole("link", { name: "Projects" }))
    expect(back).toHaveBeenCalledTimes(1)
    expect(screen.getByText("Activity panel")).toBeTruthy()
    await fireEvent.press(screen.getByRole("tab", { name: "Files" }))
    expect(onSectionChange).toHaveBeenCalledWith("files")
    expect(screen.getByText("Files panel")).toBeTruthy()
  })

  it("drops its actions under the title on a narrow screen", async () => {
    await render(<PageHeader title="Invoices" actions={<Button label="New invoice" variant="primary" />} />)
    const row = () => screen.getByTestId("dna:PageHeaderRow")
    expect(row().props.style.flexDirection).toBe("row")
    await fireEvent(screen.getByTestId("dna:PageHeader"), "layout", { nativeEvent: { layout: { width: 360, height: 120, x: 0, y: 0 } } })
    expect(row().props.style.flexDirection).toBe("column")
  })
})

describe("content", () => {
  it("a linked row is one link with its whole text; a disabled row does nothing", async () => {
    const open = jest.fn()
    await render(
      <List label="Files">
        <ListItem title="Brand" description="24 files" onPress={open} />
        <ListItem title="Old" onPress={open} isDisabled />
      </List>,
    )
    await fireEvent.press(screen.getByRole("link", { name: "Brand, 24 files" }))
    await fireEvent.press(screen.getByRole("link", { name: "Old" }))
    expect(open).toHaveBeenCalledTimes(1)
  })

  it("a linked card is one link named by its title, with a heading inside", async () => {
    const open = jest.fn()
    await render(<Card title="Billing" description="Plan and invoices" onPress={open} />)
    await fireEvent.press(screen.getByRole("link", { name: "Billing" }))
    expect(open).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("heading", { name: "Billing", includeHiddenElements: true })).toBeTruthy()
  })
})

describe("Table", () => {
  it("reads each row as its header and values, sorted by default, and toggles selection", async () => {
    const onSelectionChange = jest.fn()
    await render(
      <Table
        label="Invoices"
        selectionMode="multiple"
        defaultSort={{ column: "amount", direction: "descending" }}
        columns={[{ id: "name", header: "Name" }, { id: "amount", header: "Amount", kind: "number", allowsSorting: true }]}
        rows={[{ id: "a", cells: { name: "Alpha", amount: 3 } }, { id: "b", cells: { name: "Beta", amount: 20 } }, { id: "c", cells: { name: "Gone" }, isDisabled: true }]}
        onSelectionChange={onSelectionChange}
      />,
    )
    const rows = screen.getAllByRole("checkbox")
    expect(rows.map((r) => r.props.accessibilityLabel)).toEqual(["Beta, Amount 20", "Alpha, Amount 3", "Gone, Amount "])
    await fireEvent.press(rows[1]!)
    await fireEvent.press(rows[2]!)
    expect(onSelectionChange).toHaveBeenCalledTimes(1)
    expect(onSelectionChange).toHaveBeenLastCalledWith(["a"])
  })
})
