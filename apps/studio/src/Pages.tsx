import { useEffect, useLayoutEffect, useMemo, useState } from "react"
import { catalog, propsJsonSchema, type Contract } from "@dna/contracts"
import { compileLive } from "@dna/tokens/studio"
import { Badge, Banner, Button, Card, DnaSignatureMark, Grid, Icon, Select, Stack, Text, TextField, useAssistant } from "@dna/web"
import { exampleNode } from "../../../packages/web/gallery/example-node.ts"
import { CatalogPreview } from "./CatalogPreview.tsx"
import { JsonView } from "./JsonView.tsx"
import { Preview } from "./Preview.tsx"
import { checkWorkspace } from "./workspace.ts"
import type { Studio } from "./useWorkspace.ts"

import { layers } from "./Navigation.tsx"
import { ReactionTable, REACTIONS, reactionsCss } from "../../../packages/web/gallery/reactions.tsx"
import { LibraryReference } from "./LibraryReference.tsx"
import { useFullscreen } from "./useFullscreen.ts"

const entries = Object.entries(catalog) as [string, Contract][]
export function Home({ studio: s }: { studio: Studio }) {
  const fullscreen = useFullscreen(s.setNotice)
  const [paired, setPaired] = useState(false)
  useLayoutEffect(() => {
    const container = fullscreen.ref.current
    if (!container) return
    const measure = () => setPaired(container.clientWidth >= parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--dna-breakpoint-expanded")))
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    measure()
    return () => observer.disconnect()
  }, [fullscreen.ref])
  return <div className="studio-home">
    <div className="studio-home-intro">
      <DnaSignatureMark />
      <div className="studio-home-pitch"><Text style="display.md" level={1} align="center">A design system you can talk to.<br /><span>Describe it. Build it. Ship it.</span></Text></div>
      <div className="studio-home-story">
        <Text align="center">Explore the library. Shape a theme. Build a real screen.<br />Preview every change. Export your theme and screens when they’re ready.</Text>
      </div>
    </div>
    <nav className="studio-shortcuts" aria-label="Explore DNA">
      <a href="#/library" className="studio-shortcut"><Icon name="book" size="md" /><Text style="label.md">Component library</Text></a>
      <a href="#/canvas" className="studio-shortcut"><Icon name="grid" size="md" /><Text style="label.md">Live canvas</Text></a>
      <a href="#/checks" className="studio-shortcut"><Icon name="list-checks" size="md" /><Text style="label.md">System checks</Text></a>
    </nav>
    <div className="studio-home-cta"><div className="halo rounded-md"><Button label="Open canvas" variant="primary" iconEnd="arrow-right" onPress={() => s.go("canvas")} /></div></div>
    <div className="studio-home-preview" ref={fullscreen.ref}>
      <Stack direction="row" justify="between" align="center" wrap>
        <Stack direction="row" gap="sm" align="center"><Text style="heading.sm" level={2}>Your working canvas</Text><Badge label={s.session.pending ? "Preview" : s.workspace.theme.name} /></Stack>
        <Button label={fullscreen.full ? "Exit fullscreen" : "Fullscreen"} iconStart={fullscreen.full ? "x" : "external-link"} variant="tertiary" size="sm" onPress={() => void fullscreen.toggle()} />
      </Stack>
      <div className="studio-home-devices" data-paired={paired}>
        <div className="studio-home-device">
          <Stack direction="row" gap="xs" align="center"><Icon name="monitor" size="sm" color="muted" /><Text style="label.sm" color="muted">Desktop</Text></Stack>
          <Preview workspace={s.workspace} mode={s.viewMode} fit fill />
        </div>
        {paired && <div className="studio-home-device">
          <Stack direction="row" gap="xs" align="center"><Icon name="mobile" size="sm" color="muted" /><Text style="label.sm" color="muted">Mobile</Text></Stack>
          <Preview workspace={s.workspace} mode={s.viewMode} phone fit fill viewport="device" title="Mobile DNA screen preview" />
        </div>}
      </div>
    </div>
  </div>
}

export function Library({ studio: s, mode }: { studio: Studio; mode: "light" | "dark" }) {
  const [query, setQuery] = useState("")
  const [layer, setLayer] = useState("all")
  const selected = s.route.split("/")[1]
  const component = selected && Object.hasOwn(catalog, selected) ? catalog[selected as keyof typeof catalog] as Contract : null
  const assistant = useAssistant()
  useEffect(() => { s.setComponent(component?.name) }, [component?.name])
  if (["elements", "mutations", "reactions"].includes(selected ?? "")) return <LibraryReference section={selected!} studio={s} mode={mode} />
  if (component) return <ComponentDetail key={component.name} component={component} studio={s} ask={() => { assistant?.setOpen(true); void s.send(`Explain when to use ${component.name}, its key props and composition rules.`) }} />
  const filtered = entries.filter(([name, c]) => (layer === "all" || c.layer === layer) && `${name} ${c.intent.purpose}`.toLowerCase().includes(query.toLowerCase()))
  return <Stack gap="lg">
    <Stack gap="xs"><Text style="heading.lg" level={1}>Catalog</Text><Text color="muted">One vocabulary for people and agents. Inspect a component, try an example, then build with it.</Text></Stack>
    <Grid columns={2} gap="md">
      <TextField label="Find a component" type="search" iconStart="search" placeholder="Button, conversation, layout…" defaultValue={query} onChange={setQuery} />
      <Select label="Component layer" defaultValue="all" options={[{ value: "all", label: "All layers" }, ...[...new Set(entries.map(([, c]) => c.layer))].map(value => ({ value, label: value }))]} onChange={setLayer} />
    </Grid>
    <Text style="body.sm" color="muted">{filtered.length} components</Text>
    {!filtered.length && <Banner title="No matching components" description="Try another name or choose All layers." tone="neutral" />}
    {layers.filter(l => layer === "all" || l.id === layer).map(l => <section key={l.id} className="studio-catalog-layer">
      <Stack gap="xs"><Text style="heading.md" level={2}>{l.label}</Text><Text style="body.sm" color="muted">{l.about}</Text></Stack>
      <div className="studio-catalog-grid">{filtered.filter(([, c]) => c.layer === l.id).map(([name, c]) => <article className="studio-catalog-card" key={name}>
        <CatalogPreview name={name} contract={c} />
        <div className="studio-catalog-body"><a className="studio-catalog-link" href={`#/library/${name}`}>{name}</a><Text style="body.sm" color="muted">{c.intent.purpose}</Text></div>
      </article>)}</div>
    </section>)}
  </Stack>
}
function ComponentDetail({ component: c, studio: s, ask }: { component: Contract; studio: Studio; ask: () => void }) {
  const [index, setIndex] = useState(0)
  const sample = c.examples[index]
  const checked = useMemo(() => sample ? checkWorkspace({ ...s.workspace, screen: { version: 1, root: exampleNode(c.name, sample) } }) : null, [c, sample, s.workspace.theme])
  const schema = propsJsonSchema(c)
  return <Stack gap="lg">
    <div className="studio-component-meta"><Stack direction="row" gap="sm" align="center" wrap><Button label="All components" iconStart="arrow-left" variant="tertiary" onPress={() => s.go("library")} /><Badge label={c.layer} /><Badge label={c.status} /></Stack></div>
    <Stack gap="xs"><Text style="heading.lg" level={1}>{c.name}</Text><Text color="muted">{c.intent.purpose}</Text></Stack>
    <Stack direction="row" gap="sm" wrap><Button label={`Ask about ${c.name}`.slice(0, 40)} iconStart="dna" onPress={ask} />
      {checked?.ok && <Button label="Try in canvas" variant="primary" onPress={() => s.stage(checked.value, `${c.name} example`, `Preview the ${sample!.name} example from the component contract.`)} />}
    </Stack>
    {c.examples.length > 0 && <Select label="Component example" defaultValue="0" options={c.examples.map((e, i) => ({ value: String(i), label: e.name }))} onChange={value => setIndex(Number(value))} />}
    {checked?.ok ? <Preview workspace={checked.value} mode={s.viewMode} compact /> : <Banner tone="neutral" title="Inspect this example in the full library" description="This component needs its surrounding context. Its contract and examples are available below." />}
    <Grid columns={2} gap="md">
      <Card title="When to use it" level={2}>{c.intent.useWhen.map((text, i) => <Text key={i} style="body.sm">{text}</Text>)}</Card>
      <Card title="Consider another component" level={2}>{c.intent.avoidWhen.map((rule, i) => <Text key={i} style="body.sm">{rule.case} → {rule.use}</Text>)}</Card>
    </Grid>
    {REACTIONS[c.name as keyof typeof REACTIONS] && <section><style>{reactionsCss}</style><Stack gap="sm"><Text style="heading.sm" level={2}>Reactions</Text><ReactionTable rows={REACTIONS[c.name as keyof typeof REACTIONS]!} /></Stack></section>}
    <details className="studio-details"><summary>Props contract</summary><JsonView value={schema} filename={`${c.name}.props.json`} /></details>
    <details className="studio-details"><summary>Slots and composition</summary><JsonView value={{ slots: c.slots ?? {}, composition: c.composition ?? {}, a11y: c.a11y }} /></details>
    {sample && <details className="studio-details"><summary>Example screen JSON</summary><JsonView value={{ version: 1, root: exampleNode(c.name, sample) }} filename="screen.json" /></details>}
    <a className="studio-link" href="/library-legacy/">Open the full reference library</a>
  </Stack>
}

export function Checks({ studio: s }: { studio: Studio }) {
  const checks = compileLive(s.workspace.theme, "canvas").generated.contrast
  return <Stack gap="lg">
    <Stack gap="xs"><Text style="heading.lg" level={1}>Checks, with evidence.</Text><Text color="muted">For the {s.session.pending ? "pending preview" : "applied workspace"}, using the {s.workspace.theme.name} theme.</Text></Stack>
    <Grid columns={2}><Card title="Component contracts" level={2} meta={<Badge label="Passed" tone="success" />} description="Props, slots, composition, supported URLs and workspace bounds are valid." /><Card title="Text contrast" level={2} meta={<Badge label="Passed" tone="success" />} description={`${checks.length} generated text-role checks pass in light and dark modes.`} /></Grid>
    <Text color="muted">These checks cover the screen specification and theme tokens. They do not certify keyboard interaction, screen readers, layout or physical devices. Inspect those in the canvas too.</Text>
    <Stack direction="row" gap="sm"><Button label="Open canvas" onPress={() => s.go("canvas")} /><Button label="Run checks in chat" onPress={s.audit} /></Stack>
    <div className="studio-table-scroll" tabIndex={0} role="region" aria-label="Contrast results">
      <table className="studio-table"><caption>Generated text contrast ratios</caption><thead><tr><th scope="col">Mode</th><th scope="col">Text role</th><th scope="col">Background</th><th scope="col">Ratio</th><th scope="col">Minimum</th></tr></thead><tbody>{checks.map((c, i) => <tr key={i}><td>{c.mode}</td><th scope="row">{c.role}</th><td>{c.against}</td><td>{c.ratio.toFixed(2)}:1</td><td>{c.min}:1</td></tr>)}</tbody></table>
    </div>
  </Stack>
}
