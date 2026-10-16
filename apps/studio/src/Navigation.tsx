import { catalog, type Contract } from "@dna/contracts"
import { useEffect, useRef, useState } from "react"
import { Badge, CommandPalette, SearchBar, Sidebar, useAssistant } from "@dna/web"
import type { Studio } from "./useWorkspace.ts"
export const layers = [
  { id: "atom", label: "Atoms", about: "The essentials: type, layout, icons and status." },
  { id: "molecule", label: "Molecules", about: "Small interactions with a clear purpose." },
  { id: "compound", label: "Compounds", about: "Connected controls, composed for a task." },
  { id: "organism", label: "Organisms", about: "Complete regions, ready to work together." },
  { id: "ecosystem", label: "Ecosystems", about: "The frame that brings a product together." },
] as const
export const components = Object.entries(catalog) as [string, Contract][]
export function Navigation({ studio: s }: { studio: Studio }) {
  const assistant = useAssistant()
  const automaticCompact = useRef(false)
  const previousWidth = useRef(innerWidth)
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => {
    const adapt = () => {
      const css = getComputedStyle(document.documentElement)
      const expanded = parseFloat(css.getPropertyValue("--dna-breakpoint-expanded"))
      if (innerWidth < expanded && previousWidth.current >= expanded) assistant?.setOpen(false)
      previousWidth.current = innerWidth
      const comfortable = ["--dna-size-sidebar-md", "--dna-size-panel-md", "--dna-size-content-md"].reduce((sum, token) => sum + parseFloat(css.getPropertyValue(token)), 0)
      const compact = s.route === "canvas" && Boolean(assistant?.open) && innerWidth < comfortable && innerWidth >= expanded
      if (compact !== automaticCompact.current) setCollapsed(compact)
      automaticCompact.current = compact
    }
    adapt(); addEventListener("resize", adapt)
    return () => removeEventListener("resize", adapt)
  }, [s.route, assistant?.open])
  const library = s.route.split("/")[0] === "library"
  const current = ["home", "canvas", "checks", "library", "library/catalog", "library/elements", "library/mutations", "library/reactions", ...components.map(([name]) => `library/${name}`)].includes(s.route) ? s.route : "home"
  return <Sidebar label="Workspace navigation" current={current} collapsible={!library} collapsed={collapsed} onCollapsedChange={setCollapsed} peek
    search={<CommandPalette label="Find in DNA" placeholder="Find a page or component…" onNavigate={s.go}
      groups={[
        { label: "Workspace", items: [
          { id: "home", label: "Home", icon: "home", href: "#/home" },
          { id: "canvas", label: "Canvas", icon: "grid", href: "#/canvas" },
          { id: "checks", label: "Checks", icon: "list-checks", href: "#/checks" },
        ] },
        { label: "Library", items: ["Catalog", "Elements", "Mutations", "Reactions"].map(label => ({ id: `library/${label.toLowerCase()}`, label, href: `#/library/${label.toLowerCase()}` })) },
        ...layers.map(layer => ({ label: layer.label, items: components.filter(([, c]) => c.layer === layer.id).map(([name]) => ({ id: `library/${name}`, label: name, href: `#/library/${name}`, keywords: [layer.label] })) })),
      ]} trigger={<SearchBar label="Find in DNA" placeholder="Find…" />} />}
    groups={[
      { items: [
        { id: "home", label: "Home", icon: "home", href: "#/home" },
        { id: "library", label: "Library", icon: "book", href: "#/library" },
        { id: "canvas", label: "Canvas", icon: "grid", href: "#/canvas" },
        { id: "checks", label: "Checks", icon: "list-checks", href: "#/checks" },
      ] },
      ...(library ? [
        { label: "Library", items: [
          { id: "library/catalog", label: "Catalog", href: "#/library/catalog" },
          { id: "library/elements", label: "Elements", href: "#/library/elements" },
          { id: "library/mutations", label: "Mutations", href: "#/library/mutations" },
          { id: "library/reactions", label: "Reactions", href: "#/library/reactions" },
        ] },
        { label: "Components", items: layers.map(layer => ({ id: `layer-${layer.id}`, label: layer.label, count: components.filter(([, c]) => c.layer === layer.id).length,
          items: components.filter(([, c]) => c.layer === layer.id).map(([name]) => ({ id: `library/${name}`, label: name, href: `#/library/${name}` })) })) },
      ] : []),
    ]} onNavigate={s.go} footer={<Badge label="Browser workspace" />} />
}
