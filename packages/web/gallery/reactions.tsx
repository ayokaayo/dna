/**
 * Reactions: how components respond to the user (hover, press, focus,
 * disabled) and the signals fields give back. Each component's page shows its
 * own table; the Reactions page states the few rules they all follow.
 */
import type { CatalogName } from "../src/index.ts"
import { useEffect, useRef, type ReactNode } from "react"
import { Button, Checkbox, Link, RadioGroup, Select, Stack, Switch, Text, TextArea, TextField } from "../src/index.ts"

const STATES = [
  { name: "idle", attrs: [] },
  { name: "hover", attrs: ["data-hovered"] },
  { name: "pressed", attrs: ["data-hovered", "data-pressed"] },
  { name: "focus", attrs: ["data-focus-visible", "data-focus-within"] },
  { name: "disabled", attrs: ["data-disabled"] },
] as const
type StateName = (typeof STATES)[number]["name"]

/** Pins a state's data attributes on the control inside, which is what the renderer sets on real interaction. */
function Pinned({ attrs, children }: { attrs: readonly string[]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const target = ref.current?.querySelector("button, a, .stroke-control, .check-control")
    for (const a of attrs) target?.setAttribute(a, "true")
  })
  return <div ref={ref} className="rx-cell">{children}</div>
}

interface Row {
  label: string
  /** States this row has; links have no disabled state, fields no pressed one. */
  states?: readonly StateName[]
  render: (disabled: boolean) => ReactNode
}

const opts = [{ value: "eu", label: "Europe" }, { value: "us", label: "United States" }]

/** One table per component that reacts to the user. */
export const REACTIONS: Partial<Record<CatalogName, Row[]>> = {
  Button: (["primary", "secondary", "tertiary", "danger"] as const).map((v) => ({
    label: v,
    render: (d: boolean) => <Button label="Save" variant={v} isDisabled={d} />,
  })),
  Menu: [{ label: "trigger", render: (d) => <Button label="Sort" iconEnd="chevron-down" isDisabled={d} /> }],
  TextField: [{ label: "field", states: ["idle", "hover", "focus", "disabled"], render: (d) => <TextField label="Name" defaultValue="Vinna" isDisabled={d} /> }],
  TextArea: [{ label: "field", states: ["idle", "hover", "focus", "disabled"], render: (d) => <TextArea label="Notes" rows={2} defaultValue="Ships Friday" isDisabled={d} /> }],
  Select: [{ label: "field", states: ["idle", "hover", "focus", "disabled"], render: (d) => <Select label="Region" options={opts} defaultValue="eu" isDisabled={d} /> }],
  Checkbox: [
    { label: "off", render: (d) => <Checkbox label="Remember" isDisabled={d} /> },
    { label: "on", render: (d) => <Checkbox label="Remember" defaultSelected isDisabled={d} /> },
  ],
  RadioGroup: [
    { label: "off", render: (d) => <RadioGroup label="Plan" options={[{ value: "a", label: "Daily" }, { value: "b", label: "Weekly" }]} isDisabled={d} /> },
    { label: "on", render: (d) => <RadioGroup label="Plan" options={[{ value: "a", label: "Daily" }, { value: "b", label: "Weekly" }]} defaultValue="a" isDisabled={d} /> },
  ],
  Switch: [
    { label: "off", render: (d) => <Switch label="Sync" isDisabled={d} /> },
    { label: "on", render: (d) => <Switch label="Sync" defaultSelected isDisabled={d} /> },
  ],
  Link: [{ label: "link", states: ["idle", "hover", "pressed", "focus"], render: () => <Link label="Billing" href="#reactions" /> }],
}

/** Rows of a component's conditions against the states it goes through. */
export function ReactionTable({ rows }: { rows: Row[] }) {
  const states = STATES.filter((s) => rows.some((r) => (r.states ?? STATES.map((x) => x.name)).includes(s.name)))
  return (
    <div className="rx-wrap">
      <table className="rx-table">
        <thead>
          <tr>
            <th />
            {states.map((s) => <th key={s.name} scope="col">{s.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              {states.map((s) => (
                <td key={s.name}>
                  {(r.states ?? STATES.map((x) => x.name)).includes(s.name) ? (
                    <Pinned attrs={s.attrs}>{r.render(s.name === "disabled")}</Pinned>
                  ) : (
                    <span className="rx-none">–</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Rule({ n, title, children, demo }: { n: number; title: string; children: string; demo: ReactNode }) {
  return (
    <section className="rx-rule">
      <Stack gap="2xs">
        <Text style="label.sm" color="subtle">{`Rule ${n}`}</Text>
        <Text style="heading.sm" level={3}>{title}</Text>
        <Text style="body.sm" color="muted">{children}</Text>
      </Stack>
      <div className="rx-demo">{demo}</div>
    </section>
  )
}

const ALL_STATES = [STATES[0], STATES[1], STATES[2], STATES[3]] as const

/** The rules every component's reactions follow, each shown once. */
export function ReactionsGuide({ componentLinks }: { componentLinks: ReactNode }) {
  return (
    <Stack gap="xl">
      <Stack gap="2xs">
        <Text style="heading.lg" level={2}>Reactions</Text>
        <Text style="body.md" color="muted">How every component responds to a pointer, a key and a value. Five rules cover all of them; each component's page shows its full table.</Text>
      </Stack>
      <Rule n={1} title="Every state changes one thing" demo={
        <div className="rx-row">
          {ALL_STATES.map((s) => (
            <Stack key={s.name} gap="2xs" align="center">
              <Pinned attrs={s.attrs}><Button label="Save" /></Pinned>
              <Text style="label.sm" color="subtle">{s.name}</Text>
            </Stack>
          ))}
        </div>
      }>
        Hover darkens the stroke, pressing also fills and shrinks slightly, focus thickens the stroke. Nothing else moves.
      </Rule>
      <Rule n={2} title="One stroke, never two" demo={
        <div className="rx-row">
          <Pinned attrs={["data-focus-visible", "data-focus-within"]}><TextField label="Name" defaultValue="Vinna" /></Pinned>
          <Pinned attrs={["data-focus-visible"]}><Button label="Save" /></Pinned>
        </div>
      }>
        Focus thickens a control's own stroke inward instead of adding a ring around it, so a focused control never shows a double line and nothing shifts.
      </Rule>
      <Rule n={3} title="Disabled always wins" demo={
        <div className="rx-row">
          {(["primary", "secondary", "tertiary", "danger"] as const).map((v) => <Button key={v} label={v} variant={v} isDisabled />)}
          <Checkbox label="On" defaultSelected isDisabled />
        </div>
      }>
        A disabled control looks the same whatever its variant or value: hierarchy and colour mean nothing on something you cannot use.
      </Rule>
      <Rule n={4} title="On means yes, in green" demo={
        <div className="rx-row">
          <Checkbox label="Remember me" defaultSelected />
          <Switch label="Sync" defaultSelected />
          <RadioGroup label="Billing" options={[{ value: "a", label: "Monthly" }, { value: "b", label: "Yearly" }]} defaultValue="a" />
        </div>
      }>
        Checked boxes and switches turn green because they say yes. A selected radio picks one of several, so it stays dark.
      </Rule>
      <Rule n={5} title="Fields signal in three tones" demo={
        <div className="rx-signals">
          <TextField label="Email" defaultValue="vinna@example" message={{ tone: "error", text: "Enter a full email address" }} />
          <TextField label="Username" defaultValue="vinna.garciano" message={{ tone: "success", text: "Username is available" }} />
          <TextField label="Phone" message={{ tone: "info", text: "We text a code to this number" }} />
        </div>
      }>
        Error is red and marks the field invalid; success is green; info is blue. Each has its icon before the text, so colour never carries it alone. Only an error turns the stroke red.
      </Rule>
      <Stack gap="xs">
        <Text style="heading.sm" level={3}>Every reaction table</Text>
        {componentLinks}
      </Stack>
    </Stack>
  )
}

export const reactionsCss = `
.rx-wrap { max-width: 100%; overflow-x: auto; border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-md); background: var(--dna-color-bg-surface); }
.rx-table { border-collapse: collapse; width: 100%; }
.rx-table th { font-family: var(--dna-font-family-text); font-size: var(--dna-text-label-sm-font-size); font-weight: var(--dna-text-label-sm-font-weight); color: var(--dna-color-fg-muted); text-align: start; padding: var(--dna-space-xs) var(--dna-space-md); white-space: nowrap; }
.rx-table thead th { background: var(--dna-color-bg-sunken); border-bottom: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.rx-table tbody th { font-family: var(--dna-font-family-code); width: 1%; }
.rx-table td { padding: var(--dna-space-md); vertical-align: middle; min-width: 9rem; }
.rx-table tbody tr + tr > * { border-top: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.rx-cell { display: flex; }
.rx-none { color: var(--dna-color-fg-subtle); }
.rx-rule { display: grid; grid-template-columns: minmax(0, 18rem) minmax(0, 1fr); gap: var(--dna-space-lg); padding-top: var(--dna-space-lg); border-top: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.rx-demo { padding: var(--dna-space-lg); background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-md); min-width: 0; }
.rx-row { display: flex; flex-wrap: wrap; gap: var(--dna-space-lg); align-items: flex-end; }
.rx-signals { display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: var(--dna-space-lg); }
@media (max-width: 760px) { .rx-rule { grid-template-columns: minmax(0, 1fr); } }
`
