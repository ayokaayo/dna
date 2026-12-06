import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { type Contract, type ExampleNode } from "@dna/contracts"
import { renderSpec } from "@dna/web"
import { exampleNode } from "../../../packages/web/gallery/example-node.ts"

const inline = new Set(["Stack", "Surface", "Text", "Icon", "Link", "Spinner", "Avatar", "Kbd", "Badge", "Counter", "StatusDot", "AiMark", "Citation", "ThinkingIndicator", "Button", "Checkbox", "Switch", "Tooltip", "Menu", "Dialog", "DialogTrigger", "Popover", "CommandPalette", "Reasoning", "ToolCall"])
const framed = new Set(["AppShell", "Conversation", "AssistantPanel", "Sidebar"])
const compactMedia = new Set(["Image"])

/** Specimens retain the component's real props and disable global navigation shortcuts. */
function specimen(node: ExampleNode): ExampleNode {
  return { ...node, ...(node.type === "CommandPalette" || node.type === "SearchBar" ? { props: { ...node.props, shortcut: false } } : {}),
    ...(node.slots ? { slots: Object.fromEntries(Object.entries(node.slots).map(([key, value]) => [key, Array.isArray(value) ? value.map(specimen) : value])) } : {}) }
}

export function CatalogPreview({ name, contract }: { name: string; contract: Contract }) {
  const viewport = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const node = useMemo(() => {
    // Compact examples communicate the layout instead of shrinking its labels.
    const example = name === "Stack" ? contract.examples.find(e => e.name === "Column") : name === "Grid" ? contract.examples.find(e => e.name === "Fixed columns") : name === "Divider" ? contract.examples.find(e => e.name === "Strong") : contract.examples[0]
    if (!example) return null
    const node = specimen(exampleNode(name, example))
    if (name === "Skeleton") return { type: "Surface", props: { background: "canvas", padding: "md", radius: "md" }, slots: { default: [node] } }
    if (name === "Grid") return { ...node, props: { ...node.props, columns: 3 } }
    if (name === "Icon" || name === "Spinner") return { ...node, props: { ...node.props, size: "lg" } }
    return node
  }, [name, contract])
  const layout = framed.has(name) ? "frame" : compactMedia.has(name) ? "media" : inline.has(name) ? "inline" : ["compound", "organism", "ecosystem"].includes(contract.layer) ? "region" : "field"
  useLayoutEffect(() => {
    const fit = () => {
      if (!viewport.current || !content.current) return
      const { clientWidth: width, clientHeight: height } = viewport.current
      const child = content.current
      setScale(Math.min(1, width / Math.max(child.offsetWidth, child.scrollWidth, 1), height / Math.max(child.offsetHeight, child.scrollHeight, 1)))
    }
    const observer = new ResizeObserver(fit)
    if (viewport.current) observer.observe(viewport.current)
    if (content.current) observer.observe(content.current)
    fit()
    return () => observer.disconnect()
  }, [node])
  return <div className="studio-catalog-preview" data-component={name} data-layout={layout} inert aria-hidden="true">
    <div className="studio-specimen-viewport" ref={viewport}>
      <div className="studio-specimen" data-dna-theme="zero" ref={content} style={{ "--specimen-scale": scale } as CSSProperties}>{node && renderSpec(node)}</div>
    </div>
  </div>
}
