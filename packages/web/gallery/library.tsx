/**
 * The library, organised like life: elements (tokens) bond into atoms,
 * molecules and compounds, which live as organisms in an ecosystem. A sidebar
 * reaches every page; each component has its own sub pages.
 */
import { ICON_NAMES, LAYERS, catalog, propsJsonSchema, type Contract, type ExampleNode, type Ghost, type Layer } from "@dna/contracts"
import { useMemo, useState, type ReactNode } from "react"
import accountSettings from "../../../examples/screens/account-settings.json"
import projectDetail from "../../../examples/screens/project-detail.json"
import dashboard from "../../../examples/screens/dashboard.json"
import workspace from "../../../examples/screens/workspace.json"
import assistant from "../../../examples/screens/assistant.json"
import agentRun from "../../../examples/screens/agent-run.json"
import { Badge, Button, Stack, Switch, Tabs, Text, TextField, renderSpec, showToast, type CatalogName } from "../src/index.ts"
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
      <TextField label="Find" iconStart="search" type="search" placeholder="Name or purpose" onChange={setQuery} />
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
              <span className="lib-nav-heading">{`${LAYER_INFO[layer].title} · 0`}</span>
              <span className="lib-nav-empty">None yet</span>
            </div>
          )
        }
        return (
          <div key={layer} className="lib-nav-group">
            <span className="lib-nav-heading">{`${LAYER_INFO[layer].title} · ${items.length + specs.length}`}</span>
            {items.map(([name, c]) => {
              const open = route.kind === "component" && route.name === name
              return (
                <div key={name} className="lib-nav-tree">
                  <NavItem
                    route={{ kind: "component", name, sub: "overview" }}
                    current={open ? { kind: "component", name, sub: "overview" } : route}
                    go={go}
                    meta={c.status !== "stable" ? <span className="lib-nav-meta">{c.status === "experimental" ? "exp" : c.status}</span> : undefined}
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

function Card({ name, c, go }: { name: CatalogName; c: Contract; go: (r: Route) => void }) {
  return (
    <a
      className="lib-card"
      href={hashOf({ kind: "component", name, sub: "overview" })}
      onClick={(e) => {
        e.preventDefault()
        go({ kind: "component", name, sub: "overview" })
      }}
    >
      <span className="lib-card-head">
        <Text style="heading.sm">{name}</Text>
        <Badge label={c.status} tone={statusTone(c.status)} />
      </span>
      <Text style="body.sm" color="muted">{c.intent.purpose}</Text>
    </a>
  )
}

/** Every layer, from atoms up, with a card per component. */
export function Catalog({ go }: { go: (r: Route) => void }) {
  return (
    <Stack gap="xl">
      <Stack gap="2xs">
        <Text style="heading.lg" level={2}>Catalog</Text>
        <Text style="body.md" color="muted">
          Elements (the tokens) bond into atoms, atoms into molecules, molecules into compounds, and those live together as organisms and ecosystems. DNA is the code that brings them to life: it renders them on every platform, mutates them through themes and reproduces them from specs.
        </Text>
      </Stack>
      {LAYERS.map((layer) => {
        const items = entries.filter(([, c]) => c.layer === layer)
        return (
          <section key={layer} className="lib-section">
            <Stack gap="2xs">
              <Text style="heading.md" level={3}>{`${LAYER_INFO[layer].title} · ${items.length + (layer === "organism" ? ORGANISMS.length : 0)}`}</Text>
              <Text style="body.sm" color="muted">{LAYER_INFO[layer].about}</Text>
            </Stack>
            {items.length > 0 || layer === "organism" ? (
              <div className="lib-cards">
                {items.map(([name, c]) => <Card key={name} name={name} c={c} go={go} />)}
                {layer === "organism" &&
                  ORGANISMS.map((o) => (
                    <a
                      key={o.id}
                      className="lib-card"
                      href={hashOf({ kind: "organism", id: o.id })}
                      onClick={(e) => {
                        e.preventDefault()
                        go({ kind: "organism", id: o.id })
                      }}
                    >
                      <Text style="heading.sm">{o.title}</Text>
                      <Text style="body.sm" color="muted">A screen spec, rendered by the same JSON on web and native.</Text>
                    </a>
                  ))}
              </div>
            ) : (
              <Text style="body.sm" color="subtle">None yet.</Text>
            )}
          </section>
        )
      })}
    </Stack>
  )
}

/** A screen spec, live or loading. */
export function OrganismPage({ id }: { id: OrganismId }) {
  const o = ORGANISMS.find((x) => x.id === id)!
  const [loading, setLoading] = useState(false)
  return (
    <Stack gap="lg">
      <Stack gap="2xs">
        <Text style="heading.lg" level={2}>{o.title}</Text>
        <Text style="body.md" color="muted">
          An organism: a whole screen written as a spec (examples/screens/{id}.json). The same JSON is checked by dna validate and drawn by the native renderer. Loading draws it as ghosts.
        </Text>
      </Stack>
      <Switch label="Loading" onChange={setLoading} />
      <div className="lib-stage" {...(FRAMED.has(o.spec.root.type) && { "data-frame": "" })}>{renderSpec(o.spec.root as ExampleNode, { loading })}</div>
      <details className="lib-details">
        <summary>Spec</summary>
        <Code value={o.spec} />
      </details>
    </Stack>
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
    <Stack gap="lg">
      <Stack gap="xs">
        <Text style="label.sm" color="subtle">{LAYER_INFO[c.layer].title.replace(/s$/, "")}</Text>
        <span className="lib-title-row">
          <Text style="heading.lg" level={2}>{name}</Text>
          <Badge label={c.status} tone={statusTone(c.status)} />
        </span>
        <Text style="body.md" color="muted">{c.intent.purpose}</Text>
      </Stack>
      <Tabs
        key={`${name}-${sub}`}
        label={`${name} pages`}
        variant="index"
        defaultValue={sub}
        onChange={(s) => go({ kind: "component", name, sub: s as Sub })}
        tabs={subs.map((s) => ({
          id: s,
          label: SUB_TITLES[s],
          icon: ({ overview: "info", examples: "grid", reactions: "sliders", contract: "file", loading: "clock" } as const)[s],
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
    </Stack>
  )
}

function OverviewSub({ name, c, go }: { name: CatalogName; c: Contract; go: (r: Route) => void }) {
  const first = c.examples[0]!
  return (
    <Stack gap="xl">
      <div className="lib-stage lib-hero">{renderSpec(exampleNode(name, first))}</div>
      <Intent c={c} go={go} />
      <dl className="lib-meta">
        <div><dt>id</dt><dd>{c.id}</dd></div>
        <div><dt>layer</dt><dd>{c.layer}</dd></div>
        <div><dt>since</dt><dd>{c.since}</dd></div>
        <div><dt>platforms</dt><dd>{c.platforms.join(", ")}</dd></div>
        <div><dt>props</dt><dd>{Object.keys(c.props.shape).length}</dd></div>
        <div><dt>events</dt><dd>{Object.keys(c.events ?? {}).length}</dd></div>
        <div><dt>examples</dt><dd>{c.examples.length}</dd></div>
      </dl>
    </Stack>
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
        <Text style="label.sm" color="muted">Use when</Text>
        <ul className="lib-list">{c.intent.useWhen.map((u) => <li key={u}>{u}</li>)}</ul>
      </Stack>
      {c.intent.avoidWhen.length > 0 && (
        <Stack gap="xs">
          <Text style="label.sm" color="muted">Avoid when</Text>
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

function Examples({ name, c }: { name: CatalogName; c: Contract }) {
  return (
    <Stack gap="lg">
      {c.examples.map((ex) => (
        <section key={ex.name} className="lib-example">
          <Stack gap="2xs">
            <Text style="label.md">{ex.name}</Text>
            {ex.description && <Text style="body.sm" color="muted">{ex.description}</Text>}
          </Stack>
          <div className="lib-stage" data-example={`${name}/${ex.name}`} {...(FRAMED.has(name) && { "data-frame": "" })}>{renderSpec(exampleNode(name, ex))}</div>
          <details className="lib-details">
            <summary>Spec</summary>
            <Code value={{ type: name, props: ex.props, ...(ex.slots && { slots: ex.slots }) }} />
          </details>
        </section>
      ))}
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
.lib { min-height: 100vh; display: grid; grid-template-columns: 15rem minmax(0, 1fr); grid-template-rows: auto 1fr; background: var(--dna-color-bg-canvas); color: var(--dna-color-fg-default); }
.lib-header { grid-column: 1 / -1; position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5; display: flex; align-items: center; justify-content: space-between; gap: var(--dna-space-md); padding: var(--dna-space-sm) var(--dna-space-lg); background: var(--dna-color-bg-canvas); border-bottom: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.lib-brand { display: flex; align-items: baseline; gap: var(--dna-space-sm); min-width: 0; }
.lib-logo { display: inline-flex; align-items: center; gap: var(--dna-space-xs); align-self: center; }
.lib-header-tools { display: flex; align-items: center; gap: var(--dna-space-xs); }
.lib-side { position: sticky; top: 3.5rem; align-self: start; height: calc(100vh - 3.5rem); overflow-y: auto; padding: var(--dna-space-md); border-right: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.lib-main { min-width: 0; padding: var(--dna-space-xl) var(--dna-space-lg) var(--dna-space-3xl); }
.lib-main > * { max-width: 920px; }
.lib-menu { display: none; }
.lib-nav { display: flex; flex-direction: column; gap: var(--dna-space-lg); }
.lib-nav-group { display: flex; flex-direction: column; gap: 1px; }
.lib-nav-heading { ${font("label-sm")} color: var(--dna-color-fg-subtle); text-transform: uppercase; letter-spacing: 0.06em; padding: 0 var(--dna-space-xs) var(--dna-space-2xs); }
.lib-nav-item { display: flex; align-items: center; justify-content: space-between; gap: var(--dna-space-xs); padding: var(--dna-space-2xs) var(--dna-space-xs); border-radius: var(--dna-radius-sm); ${font("label-md")} color: var(--dna-color-fg-muted); text-decoration: none; outline: none; }
.lib-nav-item[data-depth="1"] { padding-inline-start: var(--dna-space-lg); }
.lib-nav-empty { ${font("label-sm")} color: var(--dna-color-fg-subtle); padding: var(--dna-space-2xs) var(--dna-space-xs); }
.lib-hero { padding: var(--dna-space-2xl); display: flex; justify-content: center; }
.lib-nav-item:hover { background: var(--dna-color-bg-neutral); color: var(--dna-color-fg-default); }
.lib-nav-item:focus-visible { box-shadow: inset 0 0 0 var(--dna-border-width-focus) var(--dna-color-border-focus); color: var(--dna-color-fg-default); }
.lib-nav-item[aria-current="page"] { background: var(--dna-color-bg-neutral); color: var(--dna-color-fg-default); box-shadow: inset var(--dna-border-width-focus) 0 0 var(--dna-color-fg-default); }
.lib-nav-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lib-nav-meta { ${font("label-sm")} color: var(--dna-color-fg-subtle); }
.lib-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: var(--dna-space-sm); }
.lib-card { display: flex; flex-direction: column; gap: var(--dna-space-xs); padding: var(--dna-space-md); background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-md); color: inherit; text-decoration: none; outline: none; }
.lib-card > :last-child { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.lib-card:hover { border-color: var(--dna-color-border-control-hover); }
.lib-card:focus-visible { border-color: var(--dna-color-border-focus); box-shadow: inset 0 0 0 var(--dna-stroke-focus-extra) var(--dna-color-border-focus); }
.lib-card-head, .lib-title-row { display: flex; align-items: center; justify-content: space-between; gap: var(--dna-space-sm); }
.lib-title-row { justify-content: flex-start; }
.lib-meta { display: flex; flex-wrap: wrap; gap: var(--dna-space-2xs) var(--dna-space-lg); margin: 0; }
.lib-meta div { display: flex; gap: var(--dna-space-xs); }
.lib-meta dt { ${font("label-sm")} color: var(--dna-color-fg-subtle); }
.lib-meta dd { ${font("code-md")} margin: 0; }
.lib-example { display: flex; flex-direction: column; gap: var(--dna-space-sm); padding-bottom: var(--dna-space-lg); border-bottom: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.lib-stage { padding: var(--dna-space-lg); background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-md); min-width: 0; }
/* An app shell fills its parent's height, so its stage is a window onto a screen: bounded, unpadded. */
.lib-stage[data-frame] { padding: 0; height: min(80vh, 760px); overflow: hidden; }
.lib-ghost { max-width: 28rem; padding: var(--dna-space-lg); background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-md); }
.lib-details summary { ${font("label-sm")} color: var(--dna-color-fg-muted); cursor: default; width: fit-content; }
.lib-details summary:focus-visible { outline: var(--dna-border-width-focus) solid var(--dna-color-border-focus); outline-offset: 2px; }
.lib-details[open] summary { margin-bottom: var(--dna-space-xs); }
.lib-code { ${font("code-md")} margin: 0; padding: var(--dna-space-sm); background: var(--dna-color-bg-sunken); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-sm); overflow-x: auto; max-height: 28rem; }
.lib-section { display: flex; flex-direction: column; gap: var(--dna-space-sm); }
.lib-intent { display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: var(--dna-space-lg); }
.lib-list { margin: 0; padding-inline-start: var(--dna-space-lg); ${font("body-sm")} display: flex; flex-direction: column; gap: var(--dna-space-2xs); }
.lib-link { color: var(--dna-color-fg-default); text-decoration: underline; text-decoration-color: var(--dna-color-border-control); text-underline-offset: 0.25em; }
.lib-link:hover { text-decoration-color: currentColor; }
.lib-table-wrap { max-width: 100%; overflow-x: auto; border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-md); }
.lib-table { width: 100%; border-collapse: collapse; ${font("body-sm")} }
.lib-table th { ${font("label-sm")} color: var(--dna-color-fg-muted); text-align: start; padding: var(--dna-space-xs) var(--dna-space-sm); background: var(--dna-color-bg-sunken); white-space: nowrap; }
.lib-table td { padding: var(--dna-space-xs) var(--dna-space-sm); border-top: var(--dna-border-width-default) solid var(--dna-color-border-default); vertical-align: top; }
.lib-table td:first-child { white-space: nowrap; }
.lib-table tr[data-depth="1"] td:first-child { padding-inline-start: var(--dna-space-xl); }
.lib-table tr[data-depth="2"] td:first-child { padding-inline-start: var(--dna-space-3xl); }
.lib-table code, .lib-values code, .lib-inline { ${font("code-md")} }
.lib-req { ${font("label-sm")} color: var(--dna-color-fg-danger); margin-inline-start: var(--dna-space-xs); }
.lib-none { color: var(--dna-color-fg-subtle); }
.lib-limits { display: block; ${font("label-sm")} color: var(--dna-color-fg-subtle); }
.lib-values { display: flex; flex-wrap: wrap; gap: var(--dna-space-3xs); margin-top: var(--dna-space-2xs); }
.lib-values code { padding: 0 var(--dna-space-3xs); background: var(--dna-color-bg-neutral); border-radius: var(--dna-radius-sm); }
.lib-more { ${font("label-sm")} color: var(--dna-color-fg-default); background: none; border: 0; padding: 0; text-decoration: underline; cursor: default; }
@media (max-width: 760px) {
  .lib { grid-template-columns: minmax(0, 1fr); }
  .lib-header { padding-inline: 16px; }
  .lib-brand > :last-child { display: none; }
  .lib-menu { display: inline-flex; }
  .lib-side { display: none; position: static; height: auto; border-right: 0; border-bottom: var(--dna-border-width-default) solid var(--dna-color-border-default); padding-inline: 16px; }
  .lib[data-nav-open] .lib-side { display: block; }
  .lib-main { padding-inline: 16px; }
  .lib-stage { padding: var(--dna-space-md); }
  .lib-stage[data-frame] { padding: 0; }
  /* Notes keep a readable measure; the table scrolls inside its frame instead of crushing them. */
  .lib-table td:last-child { min-width: 14rem; }
}
`
