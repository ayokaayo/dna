import { catalog, type Contract } from "@dna/contracts"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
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
  const [query, setQuery] = useState("")
  const [searchVersion, setSearchVersion] = useState(0)
  const previousWidth = useRef(innerWidth)
  const [collapsed, setCollapsed] = useState(true)
  const [animateWidth, setAnimateWidth] = useState(false)
  useEffect(() => {
    const adapt = () => {
      const css = getComputedStyle(document.documentElement)
      const expanded = parseFloat(css.getPropertyValue("--dna-breakpoint-expanded"))
      if (innerWidth < expanded && previousWidth.current >= expanded) assistant?.setOpen(false)
      previousWidth.current = innerWidth
    }
    adapt(); addEventListener("resize", adapt)
    return () => removeEventListener("resize", adapt)
  }, [assistant?.setOpen])
  const library = s.route.split("/")[0] === "library"
  const current = ["home", "canvas", "checks", "library", "library/catalog", "library/elements", "library/mutations", "library/reactions", ...components.map(([name]) => `library/${name}`)].includes(s.route) ? s.route : "home"
  const destinations = [
    { id: "home", label: "Home", href: "#/home" },
    { id: "canvas", label: "Canvas", href: "#/canvas" },
    { id: "checks", label: "Checks", href: "#/checks" },
    ...["Catalog", "Elements", "Mutations", "Reactions"].map(label => ({ id: `library/${label.toLowerCase()}`, label, href: `#/library/${label.toLowerCase()}` })),
    ...components.map(([name]) => ({ id: `library/${name}`, label: name, href: `#/library/${name}` })),
  ]
  const searching = Boolean(query.trim())
  useLayoutEffect(() => { setAnimateWidth(false) }, [s.route, searching])
  const matches = destinations.filter(item => (item.id === "library/catalog" ? "library catalog" : item.label.toLowerCase()).includes(query.trim().toLowerCase()))
  // Sidebar groups hold twelve rows; split results without hiding any match.
  const results = matches.length ? Array.from({ length: Math.ceil(matches.length / 12) }, (_, i) => ({ ...(i === 0 ? { label: `${matches.length} results` } : {}), items: matches.slice(i * 12, (i + 1) * 12) })) : [{ label: "Search", items: [{ id: "no-results", label: "No matching pages or components", href: "#", isDisabled: true }] }]
  const navigate = (id: string, focusHeading = searching) => {
    if (searching) { setQuery(""); setSearchVersion(value => value + 1) }
    s.go(id)
    if (focusHeading) requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('main[aria-label="DNA workspace"] :is(h1, h2, [role="heading"])')
      heading?.setAttribute("tabindex", "-1")
      heading?.focus({ preventScroll: true })
    })
  }
  return <><div className="studio-navigation" data-animate-width={animateWidth}><Sidebar label="Workspace navigation" {...(!searching || matches.some(item => item.id === current) ? { current } : {})} collapsible={!library && !searching} collapsed={collapsed} onCollapsedChange={next => { setAnimateWidth(true); setCollapsed(next) }} peek
    search={<SearchBar key={searchVersion} label="Find in DNA" placeholder="Find…" shortcut={false} defaultValue={query} onChange={setQuery} {...(searching && matches[0] ? { onSubmit: () => navigate(matches[0]!.id) } : {})} />}
    groups={searching ? results : [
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
    ]} onNavigate={navigate} footer={<Badge label="Browser workspace" />} /></div>
    <CommandPalette label="Search DNA" placeholder="Search pages and components…" onNavigate={id => navigate(id, true)} groups={[
      { label: "Workspace", items: destinations.slice(0, 3) },
      { label: "Library", items: destinations.slice(3, 7).map(item => ({ ...item, keywords: ["library"] })) },
      // A palette group holds twenty commands; split a larger layer across groups rather than overflow the contract.
      ...layers.flatMap(layer => {
        const items = components.filter(([, contract]) => contract.layer === layer.id).map(([name]) => ({ id: `library/${name}`, label: name, href: `#/library/${name}`, keywords: [layer.label] }))
        return Array.from({ length: Math.ceil(items.length / 20) }, (_, i) => ({ label: i === 0 ? layer.label : `${layer.label} ${i + 1}`, items: items.slice(i * 20, (i + 1) * 20) }))
      }),
    ]} />
  </>
}
