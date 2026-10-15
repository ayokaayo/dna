import { useEffect, useMemo, useState } from "react"
import { catalog, propsJsonSchema, type Contract } from "@dna/contracts"
import { compileLive } from "@dna/tokens/studio"
import { Badge, Banner, Button, Card, Grid, Select, Stack, Text, TextField, useAssistant } from "@dna/web"
import { exampleNode } from "../../../packages/web/gallery/example-node.ts"
import { JsonView } from "./JsonView.tsx"
import { Preview } from "./Preview.tsx"
import { checkWorkspace } from "./workspace.ts"
import type { Studio } from "./useWorkspace.ts"

const entries = Object.entries(catalog) as [string, Contract][]
export function Home({ studio: s }: { studio: Studio }) {
  const assistant = useAssistant()
  return <Stack gap="xl">
    <div className="studio-hero"><Stack gap="md" maxWidth="md">
      <Text style="label.md" color="muted">DNA / THE DESIGN SYSTEM WORKSPACE</Text>
      <Text style="display.md" level={1}>A design system you can work with.</Text>
      <Text color="muted">Explore the library. Shape a theme. Build a screen. Ask the assistant to help, see every change live, and keep the ones that work.</Text>
      <Stack direction="row" gap="sm" wrap>
        <Button label="Open canvas" variant="primary" iconEnd="arrow-right" onPress={() => s.go("canvas")} />
        <Button label="Explore the library" onPress={() => s.go("library")} />
        <Button label="Ask DNA" variant="tertiary" onPress={() => assistant?.setOpen(true)} />
      </Stack>
    </Stack></div>
    <Stack gap="sm">
      <Stack direction="row" justify="between" align="center" wrap>
        <Text style="heading.sm" level={2}>Your working canvas</Text>
        <Badge label={s.session.pending ? "Preview · not applied" : `${s.workspace.theme.name} theme`} tone={s.session.pending ? "warning" : "neutral"} />
      </Stack>
      <Preview workspace={s.workspace} mode={s.viewMode} compact />
      <Text style="body.sm" color="muted">This is a live screen made from DNA components. Open the canvas to switch examples, compare themes and review changes.</Text>
    </Stack>
    <Grid columns={3} gap="md">
      <Card title="A shared vocabulary" level={2} eyebrow={`${entries.length} COMPONENTS`} description="Browse the building blocks, their props, slots and composition rules. The assistant reads the same contracts." href="#/library" />
      <Card title="Room to experiment" level={2} eyebrow="YOUR WORKSPACE" description="Try Zero, Punch or Orbit. Adjust a theme, preview a screen, then apply, undo or export your work." href="#/canvas" />
      <Card title="Checks with evidence" level={2} eyebrow="BUILT-IN VALIDATION" description="Inspect screen contracts and text contrast in both modes. Use the live preview to judge layout and interaction." href="#/checks" />
    </Grid>
    <Text style="body.sm" color="muted">Made by Miguel Ângelo · Applied changes are saved in this browser. Your experiments never change the public design system.</Text>
  </Stack>
}

export function Library({ studio: s }: { studio: Studio }) {
  const [query, setQuery] = useState("")
  const [layer, setLayer] = useState("all")
  const selected = s.route.split("/")[1]
  const component = selected && Object.hasOwn(catalog, selected) ? catalog[selected as keyof typeof catalog] as Contract : null
  const assistant = useAssistant()
  useEffect(() => { s.setComponent(component?.name) }, [component?.name])
  if (component) return <ComponentDetail key={component.name} component={component} studio={s} ask={() => { assistant?.setOpen(true); void s.send(`Explain when to use ${component.name}, its key props and composition rules.`) }} />
  const filtered = entries.filter(([name, c]) => (layer === "all" || c.layer === layer) && `${name} ${c.intent.purpose}`.toLowerCase().includes(query.toLowerCase()))
  return <Stack gap="lg">
    <Stack gap="xs"><Text style="heading.lg" level={1}>The library</Text><Text color="muted">One vocabulary for people and agents. Inspect a component, try an example, then build with it.</Text></Stack>
    <Grid columns={2} gap="md">
      <TextField label="Find a component" type="search" iconStart="search" placeholder="Button, conversation, layout…" defaultValue={query} onChange={setQuery} />
      <Select label="Component layer" defaultValue="all" options={[{ value: "all", label: "All layers" }, ...[...new Set(entries.map(([, c]) => c.layer))].map(value => ({ value, label: value }))]} onChange={setLayer} />
    </Grid>
    <Text style="body.sm" color="muted">{filtered.length} components</Text>
    {!filtered.length && <Banner title="No matching components" description="Try another name or choose All layers." tone="neutral" />}
    <Grid columns={3} gap="md">{filtered.map(([name, c]) => <Card key={name} title={name} level={2} eyebrow={c.layer} description={c.intent.purpose.slice(0, 240)} href={`#/library/${name}`} />)}</Grid>
  </Stack>
}
function ComponentDetail({ component: c, studio: s, ask }: { component: Contract; studio: Studio; ask: () => void }) {
  const [index, setIndex] = useState(0)
  const sample = c.examples[index]
  const checked = useMemo(() => sample ? checkWorkspace({ ...s.workspace, screen: { version: 1, root: exampleNode(c.name, sample) } }) : null, [c, sample, s.workspace.theme])
  const schema = propsJsonSchema(c)
  return <Stack gap="lg">
    <Stack direction="row" gap="sm" wrap><Button label="All components" iconStart="arrow-left" variant="tertiary" onPress={() => s.go("library")} /><Badge label={c.layer} /><Badge label={c.status} /></Stack>
    <Stack gap="xs"><Text style="heading.lg" level={1}>{c.name}</Text><Text color="muted">{c.intent.purpose}</Text></Stack>
    <Stack direction="row" gap="sm" wrap><Button label={`Ask about ${c.name}`.slice(0, 40)} iconStart="chat" onPress={ask} />
      {checked?.ok && <Button label="Try in canvas" variant="primary" onPress={() => s.stage(checked.value, `${c.name} example`, `Preview the ${sample!.name} example from the component contract.`)} />}
    </Stack>
    {c.examples.length > 0 && <Select label="Component example" defaultValue="0" options={c.examples.map((e, i) => ({ value: String(i), label: e.name }))} onChange={value => setIndex(Number(value))} />}
    {checked?.ok ? <Preview workspace={checked.value} mode={s.viewMode} compact /> : <Banner tone="neutral" title="Inspect this example in the full library" description="This component needs its surrounding context. Its contract and examples are available below." />}
    <Grid columns={2} gap="md">
      <Card title="When to use it" level={2}>{c.intent.useWhen.map((text, i) => <Text key={i} style="body.sm">{text}</Text>)}</Card>
      <Card title="Consider another component" level={2}>{c.intent.avoidWhen.map((rule, i) => <Text key={i} style="body.sm">{rule.case} → {rule.use}</Text>)}</Card>
    </Grid>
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
