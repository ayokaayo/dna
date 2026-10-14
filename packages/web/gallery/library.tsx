/**
 * The library, organised like life: elements (tokens) bond into atoms,
 * molecules and compounds, which live as organisms in an ecosystem. A sidebar
 * reaches every page; each component has its own sub pages.
 */
import { ICON_NAMES, LAYERS, catalog, propsJsonSchema, type Contract, type ExampleNode, type Ghost, type Layer } from "@dna/contracts"
import { useMemo, useState, type CSSProperties, type ReactNode } from "react"
import accountSettings from "../../../examples/screens/account-settings.json"
import projectDetail from "../../../examples/screens/project-detail.json"
import dashboard from "../../../examples/screens/dashboard.json"
import workspace from "../../../examples/screens/workspace.json"
import assistant from "../../../examples/screens/assistant.json"
import agentRun from "../../../examples/screens/agent-run.json"
import { Badge, Button, SearchBar, Stack, Switch, Tabs, Text, renderSpec, showToast, type CatalogName } from "../src/index.ts"
import { REACTIONS, ReactionTable } from "./reactions.tsx"

export type Sub = "overview" | "examples" | "reactions" | "contract" | "loading"
export const ORGANISMS = [
  { id: "workspace", title: "Workspace", spec: workspace },
  { id: "assistant", title: "Assistant", spec: assistant },
  { id: "agent-run", title: "Agent run", spec: agentRun },
  { id: "dashboard", title: "Dashboard", spec: dashboard },
  { id: "project-detail", title: "Project detail", spec: projectDetail },
  { id: "account-settings", title: "Account settings", spec: accountSettings },
] as const
type OrganismId = (typeof ORGANISMS)[number]["id"]

/** Components that fill their parent's height, so their stage is a bounded window, unpadded. */
const FRAMED = new Set<string>(["AppShell", "Conversation", "AssistantPanel"])

export type Route =
  | { kind: "catalog" }
  | { kind: "elements" }
  | { kind: "mutations" }
  | { kind: "reactions" }
  | { kind: "component"; name: CatalogName; sub: Sub }
  | { kind: "organism"; id: OrganismId }

export const LAYER_INFO: Record<Layer, { title: string; about: string }> = {
  atom: { title: "Atoms", about: "Indivisible pieces built only from elements: text, icons, layout, badges." },
  molecule: { title: "Molecules", about: "Atoms bonded into one working control: a button, a field, a switch." },
  compound: { title: "Compounds", about: "Molecules combined into a larger behaviour: dialogs, menus, tabs, toasts." },
  organism: { title: "Organisms", about: "Self-contained regions that can hold anything below them, such as a card, and whole screens written as specs." },
  ecosystem: { title: "Ecosystems", about: "Organisms living together as a product: its screens, flows and mutation." },
}

const subsOf = (name: CatalogName): Sub[] => ["overview", "examples", ...(REACTIONS[name] ? (["reactions"] as const) : []), "contract", "loading"]
const SUB_TITLES: Record<Sub, string> = { overview: "Overview", examples: "Examples", reactions: "Reactions", contract: "Contract", loading: "Loading" }

/** Hashes stay plain tokens (letters, digits, dashes), so a link straight to a page survives the artifact viewer. */
export function hashOf(r: Route): string {
  if (r.kind === "component") return r.sub === "overview" ? `#c-${r.name}` : `#c-${r.name}-${r.sub}`
  if (r.kind === "organism") return `#o-${r.id}`
  return `#${r.kind}`
}

export function routeFromHash(hash: string): Route {
  const h = hash.replace(/^#/, "")
  if (h === "elements" || h === "foundations") return { kind: "elements" }
  if (h === "mutations" || h === "themes") return { kind: "mutations" }
  if (h === "reactions") return { kind: "reactions" }
  if (h.startsWith("o-")) {
    const o = ORGANISMS.find((x) => x.id === h.slice(2))
    if (o) return { kind: "organism", id: o.id }
  }
  if (h.startsWith("c-")) {
    const [name, sub] = h.slice(2).split("-") as [string, string | undefined]
    if (name in catalog) {
      const subs = subsOf(name as CatalogName)
      return { kind: "component", name: name as CatalogName, sub: subs.find((x) => x === sub) ?? "overview" }
    }
  }
  return { kind: "catalog" }
}

const entries = Object.entries(catalog) as Array<[CatalogName, Contract]>
const statusTone = (s: Contract["status"]) => (s === "stable" ? "success" : s === "deprecated" ? "danger" : "neutral")

function NavItem({ route, current, go, children, meta, depth = 0 }: { route: Route; current: Route; go: (r: Route) => void; children: ReactNode; meta?: ReactNode; depth?: number }) {
  const selected = hashOf(route) === hashOf(current)
  return (
    <a
      href={hashOf(route)}
      className="lib-nav-item"
      data-depth={depth}
      aria-current={selected ? "page" : undefined}
      onClick={(e) => {
        e.preventDefault()
        go(route)
      }}
    >
      <span className="lib-nav-label">{children}</span>
      {meta}
    </a>
  )
}

/** Every page in one list: the elements, mutations and reactions, then every component by layer, filtered by a search. */
export function Sidebar({ route, go }: { route: Route; go: (r: Route) => void }) {
  const [query, setQuery] = useState("")
  const q = query.trim().toLowerCase()
  const match = (name: string, c: Contract) => !q || name.toLowerCase().includes(q) || c.intent.purpose.toLowerCase().includes(q) || c.id.includes(q)
  return (
    <nav className="lib-nav" aria-label="Library">
      <SearchBar label="Find a component" placeholder="Find…" onChange={setQuery} />
      {!q && (
        <div className="lib-nav-group">
          <NavItem route={{ kind: "catalog" }} current={route} go={go}>Catalog</NavItem>
          <NavItem route={{ kind: "elements" }} current={route} go={go}>Elements</NavItem>
          <NavItem route={{ kind: "mutations" }} current={route} go={go}>Mutations</NavItem>
          <NavItem route={{ kind: "reactions" }} current={route} go={go}>Reactions</NavItem>
        </div>
      )}
      {LAYERS.map((layer) => {
        const items = entries.filter(([n, c]) => c.layer === layer && match(n, c))
        const specs = layer === "organism" && !q ? ORGANISMS : []
        if (items.length === 0 && specs.length === 0) {
          if (q) return null
          return (
            <div key={layer} className="lib-nav-group">
              <span className="lib-nav-heading"><span>{LAYER_INFO[layer].title}</span><span>0</span></span>
              <span className="lib-nav-empty">None yet</span>
            </div>
          )
        }
        return (
          <div key={layer} className="lib-nav-group">
            <span className="lib-nav-heading"><span>{LAYER_INFO[layer].title}</span><span>{items.length + specs.length}</span></span>
            {items.map(([name, c]) => {
              const open = route.kind === "component" && route.name === name
              return (
                <div key={name} className="lib-nav-tree">
                  <NavItem
                    route={{ kind: "component", name, sub: "overview" }}
                    current={open ? { kind: "component", name, sub: "overview" } : route}
                    go={go}
                    meta={c.status !== "stable" ? <span className="lib-nav-meta" data-status={c.status} title={c.status} /> : undefined}
                  >
                    {name}
                  </NavItem>
                  {open &&
                    subsOf(name)
                      .filter((s) => s !== "overview")
                      .map((s) => (
                        <NavItem key={s} depth={1} route={{ kind: "component", name, sub: s }} current={route} go={go}>
                          {SUB_TITLES[s]}
                        </NavItem>
                      ))}
                </div>
              )
            })}
            {specs.map((o) => (
              <NavItem key={o.id} route={{ kind: "organism", id: o.id }} current={route} go={go}>{o.title}</NavItem>
            ))}
          </div>
        )
      })}
      {q && entries.every(([n, c]) => !match(n, c)) && <Text style="body.sm" color="muted">No component matches.</Text>}
    </nav>
  )
}

/** Thumbnail zoom by layer: small atoms drawn larger, regions and screens smaller. */
const THUMB_ZOOM: Record<Layer, number> = { atom: 1.25, molecule: 1, compound: 0.75, organism: 0.6, ecosystem: 0.5 }
/** Overlays and one-line pieces keep their own size in a thumbnail; other regions fill its width. */
const THUMB_HUG = new Set<string>(["Dialog", "DialogTrigger", "Menu", "Popover", "Tooltip", "Toast", "CommandPalette", "Reasoning", "ToolCall"])
/** Pieces too small or too tall for their layer's zoom. */
const THUMB_ZOOM_OF: Record<string, number> = { Stack: 0.7, Grid: 0.7, Icon: 2.5, Spinner: 2, StatusDot: 2.5, Counter: 1.5, Citation: 1.5 }
const THUMB_FILL = new Set<string>(["Metric", "Markdown", "SearchBar", "ListItem", "CodeBlock", "Suggestions"])

/** Whether a component is drawn at its parent's width when shown on its own (regions, and pieces that measure their container). */
const fillsWidth = (name: string, layer: Layer) =>
  !FRAMED.has(name) && (THUMB_FILL.has(name) || ((layer === "compound" || layer === "organism" || layer === "ecosystem") && !THUMB_HUG.has(name)))

/** A card's live thumbnail: the first example, drawn small and inert, so the catalog shows what each piece looks like. */
function Thumb({ node, layer, name }: { node: ExampleNode; layer: Layer; name?: string }) {
  const framed = FRAMED.has(name ?? node.type)
  const fill = !framed && fillsWidth(name ?? node.type, layer)
  return (
    <span
      className="lib-thumb"
      aria-hidden="true"
      inert
      style={{ "--thumb-zoom": framed ? 0.3 : (THUMB_ZOOM_OF[name ?? ""] ?? THUMB_ZOOM[layer]) } as CSSProperties}
      {...(framed && { "data-frame": "" })}
      {...(fill && { "data-fill": "" })}
    >
      <span className="lib-thumb-inner">{renderSpec(node)}</span>
    </span>
  )
}

/** One catalog entry: a live thumbnail over its name, status and purpose. The name's link covers the whole card. */
function CatalogCard({ route, title, about, status, thumb, go }: { route: Route; title: string; about: string; status?: Contract["status"]; thumb: ReactNode; go: (r: Route) => void }) {
  return (
    <article className="lib-card">
      {thumb}
      <span className="lib-card-body">
        <span className="lib-card-head">
          <a
            className="lib-card-link"
            href={hashOf(route)}
            onClick={(e) => {
              e.preventDefault()
              go(route)
            }}
          >
            {title}
          </a>
          {status && status !== "stable" && <span className="lib-card-status" data-status={status}>{status}</span>}
        </span>
        <Text style="body.sm" color="muted">{about}</Text>
      </span>
    </article>
  )
}

/** Every layer, from atoms up, with a live card per component. */
export function Catalog({ go }: { go: (r: Route) => void }) {
  const count = (layer: Layer) => entries.filter(([, c]) => c.layer === layer).length + (layer === "organism" ? ORGANISMS.length : 0)
  return (
    <div className="lib-page" data-wide="">
      <header className="lib-page-head">
        <Text style="heading.lg" level={2}>Catalog</Text>
        <p className="lib-lede">
          Elements (the tokens) bond into atoms, atoms into molecules, molecules into compounds, and those live together as organisms and ecosystems. DNA renders them on every platform, mutates them through themes and reproduces them from specs.
        </p>
        <nav className="lib-jump" aria-label="Layers">
          {LAYERS.map((layer) => (
            <a key={layer} href={`#catalog-${layer}`} onClick={(e) => {
              e.preventDefault()
              document.getElementById(`catalog-${layer}`)?.scrollIntoView({ behavior: "smooth", block: "start" })
            }}>
              <span>{LAYER_INFO[layer].title}</span>
              <span className="lib-jump-count">{count(layer)}</span>
            </a>
          ))}
        </nav>
      </header>
      {LAYERS.map((layer) => {
        const items = entries.filter(([, c]) => c.layer === layer)
        return (
          <section key={layer} id={`catalog-${layer}`} className="lib-layer">
            <div className="lib-layer-head">
              <Text style="heading.md" level={3}>{LAYER_INFO[layer].title}</Text>
              <span className="lib-count">{count(layer)}</span>
              <Text style="body.sm" color="muted">{LAYER_INFO[layer].about}</Text>
            </div>
            {items.length > 0 || layer === "organism" ? (
              <div className="lib-cards">
                {items.map(([name, c]) => (
                  <CatalogCard
                    key={name}
                    route={{ kind: "component", name, sub: "overview" }}
                    title={name}
                    about={c.intent.purpose}
                    status={c.status}
                    thumb={<Thumb node={exampleNode(name, c.examples[0]!)} layer={c.layer} name={name} />}
                    go={go}
                  />
                ))}
                {layer === "organism" &&
                  ORGANISMS.map((o) => (
                    <CatalogCard
                      key={o.id}
                      route={{ kind: "organism", id: o.id }}
                      title={o.title}
                      about="A screen spec, rendered by the same JSON on web and native."
                      thumb={<Thumb node={o.spec.root as ExampleNode} layer="organism" />}
                      go={go}
                    />
                  ))}
              </div>
            ) : (
              <p className="lib-empty">None yet. Organisms living together as a product land here.</p>
            )}
          </section>
        )
      })}
    </div>
  )
}

/** A screen spec, live or loading. */
export function OrganismPage({ id }: { id: OrganismId }) {
  const o = ORGANISMS.find((x) => x.id === id)!
  const [loading, setLoading] = useState(false)
  return (
    <div className="lib-page" data-wide="">
      <header className="lib-page-head">
        <span className="lib-crumb">Organism</span>
        <span className="lib-title-row">
          <Text style="heading.lg" level={2}>{o.title}</Text>
          <span className="lib-title-tools"><Switch label="Loading" onChange={setLoading} /></span>
        </span>
        <p className="lib-lede">
          A whole screen written as a spec (examples/screens/{id}.json). The same JSON is checked by dna validate and drawn by the native renderer. Loading draws it as ghosts.
        </p>
      </header>
      <div className="lib-stage" data-canvas="" {...(FRAMED.has(o.spec.root.type) && { "data-frame": "" })}>{renderSpec(o.spec.root as ExampleNode, { loading })}</div>
      <details className="lib-details">
        <summary>Spec</summary>
        <Code value={o.spec} />
      </details>
    </div>
  )
}

export function exampleNode(name: string, ex: Contract["examples"][number]): ExampleNode {
  const node: ExampleNode = { type: name, props: ex.props as Record<string, unknown>, ...(ex.slots && { slots: ex.slots }) }
  // Layout examples have no content of their own; give them three labelled boxes to arrange.
  if (!ex.slots && (name === "Stack" || name === "Grid" || name === "Surface")) {
    const box = (label: string): ExampleNode => ({
      type: "Surface",
      props: { background: "sunken", padding: "sm", radius: "sm" },
      slots: { default: [{ type: "Text", props: { style: "label.md" }, slots: { default: label } }] },
    })
    node.slots = { default: name === "Surface" ? [box("Content")] : [box("One"), box("Two"), box("Three")] }
  }
  // A divider is only legible between content, so it is shown between two labels.
  if (name === "Divider") {
    const vertical = ex.props.orientation === "vertical"
    const label = (text: string): ExampleNode => ({ type: "Text", props: { style: "body.sm" }, slots: { default: text } })
    return {
      type: "Stack",
      props: { gap: "sm", ...(vertical && { direction: "row", align: "center" }) },
      slots: { default: vertical ? [label("12 files"), node, label("3 commits")] : [label("Profile"), node, label("Security")] },
    }
  }
  // Dialogs open from a button here, so the page stays usable.
  if (name !== "Dialog") return node
  return { type: "DialogTrigger", props: {}, slots: { default: [{ type: "Button", props: { label: `Open "${ex.name}"` } }, node] } }
}

/** Live toasts, through the app API: showToast with the one ToastRegion on the page. */
function LiveToasts() {
  return (
    <Stack gap="xs">
      <Text style="label.sm" color="subtle">Live</Text>
      <Stack direction="row" gap="xs" wrap>
        <Button label="Show saved" size="sm" onPress={() => showToast({ title: "Changes saved", tone: "success" })} />
        <Button label="Show undo" size="sm" onPress={() => showToast({ title: "Moved to trash", description: "3 files", actionLabel: "Undo" })} />
        <Button
          label="Show error"
          size="sm"
          onPress={() => showToast({ title: "Couldn't upload", description: "The connection dropped before the file finished.", tone: "danger", actionLabel: "Retry" })}
        />
      </Stack>
    </Stack>
  )
}


// ---------- the component page ----------

const ghostOf = (c: Contract): Ghost => c.ghost(c.props.parse(c.examples[0]!.props))
const GHOST_SUMMARY: Partial<Record<Ghost["kind"], string>> = {
  frame: "Draws for real while loading: it is structure, known before any data arrives. Its children draw their own ghosts.",
  none: "Draws nothing while loading: it is an overlay, a transient notice or a piece of data whose colour or number would mislead.",
  slot: "Draws only its child's ghost while loading.",
}

export function ComponentPage({ name, sub, go }: { name: CatalogName; sub: Sub; go: (r: Route) => void }) {
  const c = catalog[name] as Contract
  const subs = subsOf(name)
  return (
    <div className="lib-page" data-wide="">
      <header className="lib-page-head">
        <span className="lib-crumb">{LAYER_INFO[c.layer].title.replace(/s$/, "")}</span>
        <span className="lib-title-row">
          <Text style="heading.lg" level={2}>{name}</Text>
          <Badge label={c.status} tone={statusTone(c.status)} />
        </span>
        <p className="lib-lede">{c.intent.purpose}</p>
      </header>
      <Tabs
        key={`${name}-${sub}`}
        label={`${name} pages`}
        variant="line"
        defaultValue={sub}
        onChange={(s) => go({ kind: "component", name, sub: s as Sub })}
        tabs={subs.map((s) => ({
          id: s,
          label: SUB_TITLES[s],
          ...(s === "examples" && { count: c.examples.length }),
        }))}
      />
      {sub === "overview" && <OverviewSub name={name} c={c} go={go} />}
      {sub === "examples" && <Examples name={name} c={c} />}
      {sub === "reactions" && REACTIONS[name] && (
        <Stack gap="sm">
          <Text style="body.sm" color="muted">Each state pinned side by side; the renderer sets the same attributes on real interaction. The rules behind them are on the Reactions page.</Text>
          <ReactionTable rows={REACTIONS[name]!} />
        </Stack>
      )}
      {sub === "contract" && <Inspector c={c} go={go} />}
      {sub === "loading" && <LoadingSub name={name} c={c} />}
    </div>
  )
}

/** The first example large, beside what the component is for and the facts from its contract. */
function OverviewSub({ name, c, go }: { name: CatalogName; c: Contract; go: (r: Route) => void }) {
  const first = c.examples[0]!
  const framed = FRAMED.has(name)
  return (
    <div className="lib-overview" {...(framed && { "data-frame": "" })}>
      <div className="lib-stage lib-hero" data-canvas="" {...(framed && { "data-frame": "" })} {...(fillsWidth(name, c.layer) && { "data-fill": "" })}>
        <div className="lib-hero-inner">{renderSpec(exampleNode(name, first))}</div>
      </div>
      <aside className="lib-facts">
        <Intent c={c} go={go} />
        <dl className="lib-meta">
          <div><dt>id</dt><dd>{c.id}</dd></div>
          <div><dt>since</dt><dd>{c.since}</dd></div>
          <div><dt>platforms</dt><dd>{c.platforms.join(", ")}</dd></div>
          <div><dt>props</dt><dd>{Object.keys(c.props.shape).length}</dd></div>
          <div><dt>events</dt><dd>{Object.keys(c.events ?? {}).length}</dd></div>
          <div><dt>examples</dt><dd>{c.examples.length}</dd></div>
        </dl>
      </aside>
    </div>
  )
}

function LoadingSub({ name, c }: { name: CatalogName; c: Contract }) {
  const ghost = ghostOf(c)
  return (
    <Stack gap="md">
      <Text style="body.sm" color="muted">{GHOST_SUMMARY[ghost.kind] ?? "Draws a ghost at a generic size while loading: the same ghost whatever the text, so loading screens keep one rhythm."}</Text>
      {!GHOST_SUMMARY[ghost.kind] && <div className="lib-ghost">{renderSpec(exampleNode(name, c.examples[0]!), { loading: true })}</div>}
      <Code value={ghost} />
    </Stack>
  )
}

function Intent({ c, go }: { c: Contract; go: (r: Route) => void }) {
  return (
    <div className="lib-intent">
      <Stack gap="xs">
        <Text style="label.md">Use when</Text>
        <ul className="lib-list">{c.intent.useWhen.map((u) => <li key={u}>{u}</li>)}</ul>
      </Stack>
      {c.intent.avoidWhen.length > 0 && (
        <Stack gap="xs">
          <Text style="label.md">Avoid when</Text>
          <ul className="lib-list">
            {c.intent.avoidWhen.map((a) => (
              <li key={a.case}>
                {`${a.case}: use `}
                <ContractLink id={a.use} go={go} />
              </li>
            ))}
          </ul>
        </Stack>
      )}
    </div>
  )
}

/** Examples as a grid of cards: each a stage over its name, note and spec. Screen-sized components take a full row. */
function Examples({ name, c }: { name: CatalogName; c: Contract }) {
  const framed = FRAMED.has(name)
  return (
    <Stack gap="lg">
      <div className="lib-examples" {...(framed && { "data-frame": "" })}>
        {c.examples.map((ex) => (
          <section key={ex.name} className="lib-example">
            <div className="lib-stage" data-canvas="" data-example={`${name}/${ex.name}`} {...(framed && { "data-frame": "" })}>{renderSpec(exampleNode(name, ex))}</div>
            <div className="lib-example-foot">
              <Text style="label.md">{ex.name}</Text>
              {ex.description && <Text style="body.sm" color="muted">{ex.description}</Text>}
              <details className="lib-details">
                <summary>Spec</summary>
                <Code value={{ type: name, props: ex.props, ...(ex.slots && { slots: ex.slots }) }} />
              </details>
            </div>
          </section>
        ))}
      </div>
      {name === "Toast" && <LiveToasts />}
    </Stack>
  )
}

function Code({ value }: { value: unknown }) {
  return <pre className="lib-code">{JSON.stringify(value, null, 2)}</pre>
}

// ---------- the contract inspector ----------

type Schema = {
  type?: string
  enum?: unknown[]
  default?: unknown
  description?: string
  properties?: Record<string, Schema>
  required?: string[]
  items?: Schema
  minLength?: number
  maxLength?: number
  minimum?: number
  maximum?: number
  minItems?: number
  maxItems?: number
  anyOf?: Schema[]
}

interface PropRow {
  name: string
  type: string
  values?: string[]
  required: boolean
  default?: string
  limits?: string
  description?: string
  depth: number
}

const range = (lo?: number, hi?: number, unit = "") =>
  lo === undefined && hi === undefined ? undefined : lo !== undefined && hi !== undefined ? `${lo}–${hi}${unit}` : lo !== undefined ? `≥ ${lo}${unit}` : `≤ ${hi}${unit}`

function typeOf(s: Schema): { type: string; values?: string[] } {
  if (s.enum) {
    const values = s.enum.map(String)
    if (values.length === ICON_NAMES.length && values.every((v, i) => v === ICON_NAMES[i])) return { type: "IconName" }
    return { type: "enum", values }
  }
  if (s.anyOf) return { type: s.anyOf.map((x) => typeOf(x).type).join(" | ") }
  if (s.type === "array") return { type: `${s.items ? typeOf(s.items).type : "unknown"}[]` }
  return { type: s.type ?? "any" }
}

function propRows(s: Schema, depth = 0, prefix = ""): PropRow[] {
  return Object.entries(s.properties ?? {}).flatMap(([key, p]) => {
    const t = typeOf(p)
    const limits =
      p.type === "string" ? range(p.minLength, p.maxLength, " chars") : p.type === "array" ? range(p.minItems, p.maxItems, " items") : range(p.minimum, p.maximum)
    const row: PropRow = {
      name: prefix + key,
      ...t,
      required: (s.required ?? []).includes(key) && p.default === undefined,
      ...(p.default !== undefined && { default: JSON.stringify(p.default) }),
      ...(limits && { limits }),
      ...(p.description && { description: p.description }),
      depth,
    }
    const nested = p.type === "array" && p.items?.properties ? propRows(p.items, depth + 1, `${prefix}${key}[].`) : p.properties ? propRows(p, depth + 1, `${prefix}${key}.`) : []
    return [row, ...nested]
  })
}

function Section({ title, children, count }: { title: string; children: ReactNode; count?: number }) {
  return (
    <section className="lib-section">
      <Text style="heading.sm" level={3}>{count === undefined ? title : `${title} · ${count}`}</Text>
      {children}
    </section>
  )
}

function Values({ values }: { values: string[] }) {
  const [open, setOpen] = useState(values.length <= 8)
  const shown = open ? values : values.slice(0, 6)
  return (
    <span className="lib-values">
      {shown.map((v) => <code key={v}>{v}</code>)}
      {!open && (
        <button type="button" className="lib-more" onClick={() => setOpen(true)}>{`+${values.length - shown.length} more`}</button>
      )}
    </span>
  )
}

function ContractLink({ id, go }: { id: string; go: (r: Route) => void }) {
  const hit = entries.find(([, c]) => c.id === id)
  if (!hit) return <span>{id}</span>
  return (
    <a
      className="lib-link"
      href={hashOf({ kind: "component", name: hit[0], sub: "overview" })}
      onClick={(e) => {
        e.preventDefault()
        go({ kind: "component", name: hit[0], sub: "overview" })
      }}
    >
      {hit[0]}
    </a>
  )
}

/** Everything the contract declares, read from the contract itself: nothing here is written by hand. */
export function Inspector({ c, go }: { c: Contract; go: (r: Route) => void }) {
  const schema = useMemo(() => propsJsonSchema(c) as Schema, [c])
  const rows = useMemo(() => propRows(schema), [schema])
  const [raw, setRaw] = useState(false)
  return (
    <Stack gap="xl">
      <Section title="Props" count={rows.filter((r) => r.depth === 0).length}>
        <div className="lib-table-wrap">
          <table className="lib-table">
            <thead>
              <tr><th>Prop</th><th>Type</th><th>Default</th><th>Notes</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} data-depth={r.depth}>
                  <td><code>{r.name}</code>{r.required && <span className="lib-req" title="Required">required</span>}</td>
                  <td>
                    <code>{r.type}</code>
                    {r.values && <Values values={r.values} />}
                  </td>
                  <td>{r.default ? <code>{r.default}</code> : <span className="lib-none">–</span>}</td>
                  <td>
                    {r.description}
                    {r.limits && <span className="lib-limits">{r.limits}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Text style="body.sm" color="muted">Rules across props (such as "hideLabel requires iconStart") are checked when props are parsed, on every platform.</Text>
      </Section>

      {c.events && Object.keys(c.events).length > 0 && (
        <Section title="Events" count={Object.keys(c.events).length}>
          <div className="lib-table-wrap">
            <table className="lib-table">
              <thead><tr><th>Event</th><th>When</th><th>Payload</th></tr></thead>
              <tbody>
                {Object.entries(c.events).map(([k, e]) => (
                  <tr key={k}>
                    <td><code>{`on${k[0]!.toUpperCase()}${k.slice(1)}`}</code></td>
                    <td>{e.description}</td>
                    <td>{e.payload ? <code>{e.payload}</code> : <span className="lib-none">–</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {c.slots && (
        <Section title="Slots" count={Object.keys(c.slots).length}>
          <div className="lib-table-wrap">
            <table className="lib-table">
              <thead><tr><th>Slot</th><th>Accepts</th><th>Count</th><th>Notes</th></tr></thead>
              <tbody>
                {Object.entries(c.slots).map(([k, s]) => (
                  <tr key={k}>
                    <td><code>{k}</code>{s.required && <span className="lib-req">required</span>}</td>
                    <td>{Array.isArray(s.accepts) ? s.accepts.map((id, i) => <span key={id}>{i > 0 && ", "}<ContractLink id={id} go={go} /></span>) : <code>{s.accepts}</code>}</td>
                    <td>{range(s.min, s.max) ?? <span className="lib-none">any</span>}</td>
                    <td>{s.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {c.composition?.map((r) => <Text key={r.description} style="body.sm" color="muted">{r.description}</Text>)}
        </Section>
      )}

      <Section title="Accessibility">
        <dl className="lib-meta">
          <div><dt>role</dt><dd>{c.a11y.role ?? "none"}</dd></div>
          <div><dt>accessible name</dt><dd>{c.a11y.accessibleName}</dd></div>
        </dl>
        {c.a11y.keyboard && (
          <div className="lib-table-wrap">
            <table className="lib-table">
              <thead><tr><th>Key</th><th>Does</th></tr></thead>
              <tbody>
                {Object.entries(c.a11y.keyboard).map(([k, v]) => (
                  <tr key={k}><td><code>{k}</code></td><td>{v}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {c.a11y.notes && <ul className="lib-list">{c.a11y.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      </Section>

      {(c.placement || c.encloses) && (
        <Section title="Placement">
          {c.encloses && <Text style="body.sm">Encloses its content: a boxless icon button may sit inside it.</Text>}
          {c.placement?.map((p) => (
            <Stack key={p.description} gap="2xs">
              <code className="lib-inline">{`when ${JSON.stringify(p.when)}`}</code>
              <Text style="body.sm">{p.description}</Text>
            </Stack>
          ))}
        </Section>
      )}

      {c.deprecated && (
        <Section title="Deprecated">
          <Text style="body.sm">{`${c.deprecated.reason} Removed in ${c.deprecated.removalVersion}.`}</Text>
        </Section>
      )}

      <Section title="JSON Schema">
        <Stack gap="sm">
          <Text style="body.sm" color="muted">The props schema agents and validators read, generated from the contract.</Text>
          <div>
            <Button label={raw ? "Hide schema" : "Show schema"} size="sm" iconStart={raw ? "eye-off" : "eye"} onPress={() => setRaw(!raw)} />
          </div>
          {raw && <Code value={schema} />}
        </Stack>
      </Section>
    </Stack>
  )
}

const font = (style: string) =>
  `font-family: var(--dna-font-family-${style.startsWith("code") ? "code" : style.startsWith("heading") ? "heading" : "text"}); font-size: var(--dna-text-${style}-font-size); line-height: var(--dna-text-${style}-line-height); font-weight: var(--dna-text-${style}-font-weight);`

/** The library's own layout, in tokens. Components inside it style themselves. */
export const libraryCss = `
.lib { --lib-head: 3.5rem; --lib-side: 15rem; min-height: 100vh; display: grid; grid-template-columns: var(--lib-side) minmax(0, 1fr); grid-template-rows: auto 1fr; background: var(--dna-color-bg-canvas); color: var(--dna-color-fg-default); }
.lib-header { grid-column: 1 / -1; position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5; height: var(--lib-head); display: flex; align-items: center; justify-content: space-between; gap: var(--dna-space-md); padding: 0 var(--dna-space-lg) 0 var(--dna-space-md); background: color-mix(in srgb, var(--dna-color-bg-canvas) 85%, transparent); backdrop-filter: blur(var(--dna-blur-overlay)); -webkit-backdrop-filter: blur(var(--dna-blur-overlay)); border-bottom: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.lib-brand { display: flex; align-items: center; gap: var(--dna-space-sm); min-width: 0; }
.lib-logo { display: inline-flex; align-items: center; gap: var(--dna-space-xs); padding-inline: var(--dna-space-xs); }
.lib-theme-tag { ${font("label-sm")} color: var(--dna-color-fg-muted); padding: 1px var(--dna-space-xs); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-full); }
.lib-header-tools { display: flex; align-items: center; gap: var(--dna-space-xs); }
.lib-side { position: sticky; top: var(--lib-head); align-self: start; height: calc(100vh - var(--lib-head)); overflow-y: auto; padding: var(--dna-space-md) var(--dna-space-sm) var(--dna-space-xl); border-right: var(--dna-border-width-default) solid var(--dna-color-border-default); scrollbar-width: thin; }
.lib-main { min-width: 0; padding: var(--dna-space-xl) var(--dna-space-xl) var(--dna-space-3xl); }
.lib-main > * { max-width: 72rem; margin-inline: auto; }
.lib-main > .lib-page[data-wide] { max-width: 90rem; }
.lib-menu { display: none; }

/* Sidebar */
.lib-nav { display: flex; flex-direction: column; gap: var(--dna-space-lg); }
.lib-nav-group { display: flex; flex-direction: column; gap: 1px; }
/* Group headings read as labels, not rows: small caps-style uppercase, tracked, semibold, with a rule above. */
.lib-nav-group + .lib-nav-group { padding-top: var(--dna-space-md); border-top: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.lib-nav-heading { ${font("label-sm")} font-weight: var(--dna-font-weight-semibold); text-transform: uppercase; letter-spacing: 0.06em; color: var(--dna-color-fg-subtle); padding: 0 var(--dna-space-xs) var(--dna-space-xs); display: flex; justify-content: space-between; align-items: center; }
.lib-nav-heading > :last-child { font-weight: var(--dna-font-weight-regular); letter-spacing: 0; }
.lib-nav-item { position: relative; display: flex; align-items: center; justify-content: space-between; gap: var(--dna-space-xs); height: var(--dna-size-nav-sm); padding: 0 var(--dna-space-xs); border-radius: var(--dna-radius-sm); ${font("body-sm")} color: var(--dna-color-fg-muted); text-decoration: none; outline: none; }
.lib-nav-item[data-depth="1"] { padding-inline-start: var(--dna-space-lg); }
.lib-nav-item[data-depth="1"]::before { content: ""; position: absolute; inset-block: 0; inset-inline-start: calc(var(--dna-space-xs) + 3px); width: var(--dna-border-width-default); background: var(--dna-color-border-default); }
.lib-nav-empty { ${font("body-sm")} color: var(--dna-color-fg-subtle); padding: 0 var(--dna-space-xs); }
/* A faint wash of the text colour, so the current row reads the same quiet weight in light and dark. */
.lib-nav-item:hover { background: color-mix(in srgb, var(--dna-color-fg-default) 5%, transparent); color: var(--dna-color-fg-default); }
.lib-nav-item:focus-visible { box-shadow: inset 0 0 0 var(--dna-border-width-focus) var(--dna-color-border-focus); color: var(--dna-color-fg-default); }
.lib-nav-item[aria-current="page"] { background: color-mix(in srgb, var(--dna-color-fg-default) 8%, transparent); color: var(--dna-color-fg-default); font-weight: var(--dna-font-weight-medium); }
.lib-nav-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Experimental and other non-stable parts carry a small dot, not a word, so the list stays quiet. */
.lib-nav-meta { flex-shrink: 0; width: 6px; height: 6px; border-radius: var(--dna-radius-full); background: var(--dna-color-border-control-hover); }
.lib-nav-meta[data-status="deprecated"] { background: var(--dna-color-fg-danger); }

/* Pages */
.lib-page { display: flex; flex-direction: column; gap: var(--dna-space-xl); }
.lib-page-head { display: flex; flex-direction: column; gap: var(--dna-space-xs); }
.lib-crumb { ${font("label-sm")} color: var(--dna-color-fg-subtle); }
.lib-lede { ${font("body-md")} color: var(--dna-color-fg-muted); margin: 0; max-width: 46rem; }
.lib-title-row { display: flex; align-items: center; gap: var(--dna-space-sm); }
.lib-title-tools { margin-inline-start: auto; }
.lib-jump { display: flex; flex-wrap: wrap; gap: var(--dna-space-xs); margin-top: var(--dna-space-sm); }
.lib-jump a { display: inline-flex; align-items: center; gap: var(--dna-space-xs); height: var(--dna-size-control-sm); padding: 0 var(--dna-space-xs) 0 var(--dna-space-sm); border-radius: var(--dna-radius-full); background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); ${font("label-md")} color: var(--dna-color-fg-default); text-decoration: none; outline: none; }
.lib-jump a:hover { border-color: var(--dna-color-border-control-hover); }
.lib-jump a:focus-visible { border-color: var(--dna-color-border-focus); box-shadow: inset 0 0 0 var(--dna-stroke-focus-extra) var(--dna-color-border-focus); }
.lib-jump-count, .lib-count { ${font("label-sm")} color: var(--dna-color-fg-muted); background: var(--dna-color-bg-neutral); border-radius: var(--dna-radius-full); padding: 0 var(--dna-space-xs); min-width: 1.5em; text-align: center; }

/* Catalog */
.lib-layer { display: flex; flex-direction: column; gap: var(--dna-space-md); scroll-margin-top: calc(var(--lib-head) + var(--dna-space-md)); }
.lib-layer-head { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: var(--dna-space-xs); row-gap: var(--dna-space-2xs); }
.lib-layer-head > :last-child { flex-basis: 100%; }
.lib-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr)); gap: var(--dna-space-sm); }
.lib-card { position: relative; display: flex; flex-direction: column; min-width: 0; background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-lg); overflow: hidden; transition: border-color var(--dna-duration-fast) var(--dna-easing-standard), box-shadow var(--dna-duration-fast) var(--dna-easing-standard); }
.lib-card:hover { border-color: var(--dna-color-border-control); box-shadow: var(--dna-shadow-raised); }
.lib-card:has(.lib-card-link:focus-visible) { border-color: var(--dna-color-border-focus); box-shadow: inset 0 0 0 var(--dna-stroke-focus-extra) var(--dna-color-border-focus); }
.lib-card-body { display: flex; flex-direction: column; gap: var(--dna-space-2xs); padding: var(--dna-space-sm) var(--dna-space-md) var(--dna-space-md); border-top: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.lib-card-body > :last-child { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lib-card-head { display: flex; align-items: center; justify-content: space-between; gap: var(--dna-space-xs); min-height: 1.5rem; }
.lib-card-link { ${font("label-md")} font-weight: var(--dna-font-weight-semibold); color: var(--dna-color-fg-default); text-decoration: none; outline: none; }
.lib-card-link::after { content: ""; position: absolute; inset: 0; }
/* The thumbnail: the real component, zoomed by layer and centred on a dotted canvas. Regions fill its width; screens are drawn as a window. */
.lib-thumb { position: relative; display: flex; align-items: safe center; justify-content: safe center; height: 9.5rem; padding: var(--dna-space-md); overflow: hidden; background-color: var(--dna-color-bg-canvas); background-image: radial-gradient(var(--dna-color-border-default) 1px, transparent 1px); background-size: 12px 12px; pointer-events: none; user-select: none; }
.lib-thumb-inner { display: block; zoom: var(--thumb-zoom); max-width: calc(100% / var(--thumb-zoom)); min-width: 0; }
.lib-thumb[data-fill] .lib-thumb-inner { width: calc(100% / var(--thumb-zoom)); }
.lib-thumb[data-frame] { align-items: flex-start; padding: var(--dna-space-sm) var(--dna-space-sm) 0; }
.lib-thumb[data-frame] .lib-thumb-inner { width: 960px; max-width: none; height: 640px; overflow: hidden; background: var(--dna-color-bg-canvas); border: 3px solid var(--dna-color-border-default); border-bottom: 0; border-radius: 24px 24px 0 0; }
.lib-card-status { ${font("label-sm")} color: var(--dna-color-fg-subtle); text-transform: capitalize; }
.lib-card-status[data-status="deprecated"] { color: var(--dna-color-fg-danger); }
.lib-empty { ${font("body-sm")} color: var(--dna-color-fg-subtle); margin: 0; padding: var(--dna-space-lg); border: var(--dna-border-width-default) dashed var(--dna-color-border-default); border-radius: var(--dna-radius-lg); text-align: center; }

/* Component pages */
.lib-overview { display: grid; grid-template-columns: minmax(0, 1fr) minmax(16rem, 22rem); gap: var(--dna-space-lg); align-items: start; }
.lib-overview[data-frame] { grid-template-columns: minmax(0, 1fr); }
.lib-facts { display: flex; flex-direction: column; gap: var(--dna-space-lg); padding: var(--dna-space-lg); background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-lg); }
.lib-hero { min-height: 18rem; display: flex; align-items: safe center; justify-content: safe center; padding: var(--dna-space-2xl); }
.lib-hero-inner { min-width: 0; max-width: 100%; }
.lib-hero[data-fill] .lib-hero-inner { width: 100%; max-width: 40rem; }
.lib-hero[data-frame] { padding: 0; display: block; }
.lib-hero[data-frame] .lib-hero-inner { height: 100%; }
.lib-meta { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: var(--dna-space-2xs) var(--dna-space-md); margin: 0; padding-top: var(--dna-space-md); border-top: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.lib-meta div { display: contents; }
.lib-meta dt { ${font("label-md")} color: var(--dna-color-fg-muted); }
.lib-meta dd { ${font("code-md")} margin: 0; overflow-wrap: anywhere; }
.lib-examples { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 26rem), 1fr)); gap: var(--dna-space-md); align-items: start; }
.lib-examples[data-frame] { grid-template-columns: minmax(0, 1fr); }
.lib-example { display: flex; flex-direction: column; min-width: 0; background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-lg); overflow: hidden; }
.lib-example > .lib-stage { border: 0; border-radius: 0; border-bottom: var(--dna-border-width-default) solid var(--dna-color-border-default); min-height: 9rem; display: flex; flex-direction: column; justify-content: center; }
.lib-example > .lib-stage[data-frame] { display: block; }
.lib-example-foot { display: flex; flex-direction: column; gap: var(--dna-space-2xs); padding: var(--dna-space-sm) var(--dna-space-md) var(--dna-space-md); }
.lib-example-foot .lib-details { margin-top: var(--dna-space-2xs); }
.lib-stage { padding: var(--dna-space-lg); background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-lg); min-width: 0; }
/* A stage on the dotted canvas, so a component reads as an object on a page, not a box in a box. */
.lib-stage[data-canvas] { background-color: var(--dna-color-bg-surface); background-image: radial-gradient(var(--dna-color-border-default) 1px, transparent 1px); background-size: 16px 16px; }
/* An app shell fills its parent's height, so its stage is a window onto a screen: bounded, unpadded. */
.lib-stage[data-frame] { padding: 0; height: min(80vh, 760px); overflow: hidden; background-image: none; }
.lib-ghost { max-width: 28rem; padding: var(--dna-space-lg); background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-lg); }
.lib-details summary { ${font("label-sm")} color: var(--dna-color-fg-muted); cursor: default; width: fit-content; }
.lib-details summary:hover { color: var(--dna-color-fg-default); }
.lib-details summary:focus-visible { outline: var(--dna-border-width-focus) solid var(--dna-color-border-focus); outline-offset: 2px; }
.lib-details[open] summary { margin-bottom: var(--dna-space-xs); }
.lib-code { ${font("code-md")} margin: 0; padding: var(--dna-space-sm) var(--dna-space-md); background: var(--dna-color-bg-sunken); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-md); overflow-x: auto; max-height: 28rem; }
.lib-section { display: flex; flex-direction: column; gap: var(--dna-space-sm); }
.lib-intent { display: flex; flex-direction: column; gap: var(--dna-space-lg); }
.lib-list { margin: 0; padding-inline-start: var(--dna-space-md); ${font("body-sm")} color: var(--dna-color-fg-muted); display: flex; flex-direction: column; gap: var(--dna-space-2xs); }
.lib-list li::marker { color: var(--dna-color-fg-subtle); }
.lib-link { color: var(--dna-color-fg-default); text-decoration: underline; text-decoration-color: var(--dna-color-border-control-hover); text-underline-offset: 0.25em; }
.lib-link:hover { text-decoration-color: currentColor; }
.lib-table-wrap { max-width: 100%; overflow-x: auto; background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-lg); }
.lib-table { width: 100%; border-collapse: collapse; ${font("body-sm")} }
.lib-table th { ${font("label-sm")} color: var(--dna-color-fg-muted); text-align: start; padding: var(--dna-space-xs) var(--dna-space-md); background: var(--dna-color-bg-canvas); white-space: nowrap; }
.lib-table td { padding: var(--dna-space-sm) var(--dna-space-md); border-top: var(--dna-border-width-default) solid var(--dna-color-border-default); vertical-align: top; }
.lib-table td:first-child { white-space: nowrap; }
.lib-table tr[data-depth="1"] td:first-child { padding-inline-start: var(--dna-space-xl); }
.lib-table tr[data-depth="2"] td:first-child { padding-inline-start: var(--dna-space-3xl); }
.lib-table code, .lib-values code, .lib-inline { ${font("code-md")} }
.lib-req { ${font("label-sm")} color: var(--dna-color-fg-danger); margin-inline-start: var(--dna-space-xs); }
.lib-none { color: var(--dna-color-fg-subtle); }
.lib-limits { display: block; ${font("label-sm")} color: var(--dna-color-fg-subtle); }
.lib-values { display: flex; flex-wrap: wrap; gap: var(--dna-space-3xs); margin-top: var(--dna-space-2xs); }
.lib-values code { padding: 0 var(--dna-space-2xs); background: var(--dna-color-bg-neutral); border-radius: var(--dna-radius-sm); }
.lib-more { ${font("label-sm")} color: var(--dna-color-fg-default); background: none; border: 0; padding: 0; text-decoration: underline; cursor: default; }
@media (max-width: 1100px) {
  .lib-overview { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 760px) {
  .lib { grid-template-columns: minmax(0, 1fr); }
  .lib-header { padding-inline: 16px; }
  .lib-theme-tag { display: none; }
  .lib-menu { display: inline-flex; }
  .lib-side { display: none; position: static; height: auto; border-right: 0; border-bottom: var(--dna-border-width-default) solid var(--dna-color-border-default); padding-inline: 16px; }
  .lib[data-nav-open] .lib-side { display: block; }
  .lib-main { padding: var(--dna-space-lg) 16px var(--dna-space-2xl); }
  .lib-cards { grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); }
  .lib-thumb { height: 7.5rem; }
  .lib-stage { padding: var(--dna-space-md); }
  .lib-stage[data-frame] { padding: 0; }
  .lib-hero { min-height: 12rem; padding: var(--dna-space-lg); }
  /* Notes keep a readable measure; the table scrolls inside its frame instead of crushing them. */
  .lib-table td:last-child { min-width: 14rem; }
}
`
