/**
 * Gallery: the foundations (every atom-level token) and every contract
 * example rendered by the web renderer. It doubles as the page visual
 * snapshots are taken from.
 */
import { catalog, type Contract, type ExampleNode } from "@dna/contracts"
import { defaultTheme, themeTokens, type ThemeName } from "@dna/tokens"
import { Fragment, StrictMode, useEffect, useRef, useState, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import accountSettings from "../../../examples/screens/account-settings.json"
import { Button, Checkbox, Link, RadioGroup, Select, Switch, Stack, Surface, Text, TextArea, TextField, renderSpec } from "../src/index.ts"
import { Foundations } from "./foundations.tsx"

function exampleNode(name: string, ex: Contract["examples"][number]): ExampleNode {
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

function Entry({ name, contract }: { name: string; contract: Contract }) {
  return (
    <Surface border padding="lg" radius="md">
      <Stack gap="md">
        <Stack gap="2xs">
          <Text style="heading.md" level={2}>{name}</Text>
          <Text style="body.sm" color="muted">{`${contract.intent.purpose} ${contract.layer}, ${contract.status}.`}</Text>
        </Stack>
        {contract.examples.map((ex) => (
          <Stack key={ex.name} gap="xs">
            <Text style="label.sm" color="subtle">{ex.name}</Text>
            <div data-example={`${name}/${ex.name}`}>{renderSpec(exampleNode(name, ex))}</div>
          </Stack>
        ))}
      </Stack>
    </Surface>
  )
}

/**
 * Every interaction state side by side. The renderer sets these data attributes
 * itself on real interaction; here they are pinned so each state can be seen at once.
 */
const STATES = [
  { name: "idle", attrs: [] },
  { name: "hover", attrs: ["data-hovered"] },
  { name: "pressed", attrs: ["data-hovered", "data-pressed"] },
  { name: "focus", attrs: ["data-focus-visible", "data-focus-within"] },
  { name: "disabled", attrs: ["data-disabled"] },
] as const

function Pinned({ attrs, children }: { attrs: readonly string[]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const target = ref.current?.querySelector("button, a, .stroke-control, .check-control")
    for (const a of attrs) target?.setAttribute(a, "true")
  })
  return <div ref={ref}>{children}</div>
}

function States() {
  const variants = ["primary", "secondary", "tertiary", "danger"] as const
  return (
    <Surface border padding="lg" radius="md">
      <Stack gap="lg">
        <Stack gap="2xs">
          <Text style="heading.md" level={2}>States</Text>
          <Text style="body.sm" color="muted">
            Idle, hover, pressed, focus and disabled for every button variant, the text field, checkboxes, radios, switches, selects and links. Links have no disabled state: a link that goes nowhere should not be shown. Stroked controls show focus by thickening their one stroke.
          </Text>
        </Stack>
        <div className="st-grid">
          <span />
          {STATES.map((s) => <Text key={s.name} style="label.sm" color="muted">{s.name}</Text>)}
          {variants.map((v) => (
            <Fragment key={v}>
              <Text style="code.md">{v}</Text>
              {STATES.map((s) => (
                <Pinned key={s.name} attrs={s.attrs}>
                  <Button label="Save" variant={v} isDisabled={s.name === "disabled"} />
                </Pinned>
              ))}
            </Fragment>
          ))}
          <Text style="code.md">field</Text>
          {STATES.filter((s) => s.name !== "pressed").map((s) => (
            <Pinned key={s.name} attrs={s.attrs}>
              <TextField label={s.name} defaultValue="Ana" isDisabled={s.name === "disabled"} />
            </Pinned>
          ))}
          <span />
          {([["checkbox", false], ["checked", true]] as const).map(([row, selected]) => (
            <Fragment key={row}>
              <Text style="code.md">{row}</Text>
              {STATES.map((s) => (
                <Pinned key={s.name} attrs={s.attrs}>
                  <Checkbox label="Remember" defaultSelected={selected} isDisabled={s.name === "disabled"} />
                </Pinned>
              ))}
            </Fragment>
          ))}
          {([["radio", undefined], ["radio on", "a"]] as const).map(([row, value]) => (
            <Fragment key={row}>
              <Text style="code.md">{row}</Text>
              {STATES.map((s) => (
                <Pinned key={s.name} attrs={s.attrs}>
                  <RadioGroup label={row} options={[{ value: "a", label: "Daily" }, { value: "b", label: "Weekly" }]} {...(value && { defaultValue: value })} isDisabled={s.name === "disabled"} />
                </Pinned>
              ))}
            </Fragment>
          ))}
          {([["switch", false], ["switch on", true]] as const).map(([row, selected]) => (
            <Fragment key={row}>
              <Text style="code.md">{row}</Text>
              {STATES.map((s) => (
                <Pinned key={s.name} attrs={s.attrs}>
                  <Switch label="Sync" defaultSelected={selected} isDisabled={s.name === "disabled"} />
                </Pinned>
              ))}
            </Fragment>
          ))}
          <Text style="code.md">select</Text>
          {STATES.map((s) => (
            <Pinned key={s.name} attrs={s.attrs}>
              <Select label="Region" hideLabel options={[{ value: "eu", label: "Europe" }, { value: "us", label: "United States" }]} defaultValue="eu" isDisabled={s.name === "disabled"} />
            </Pinned>
          ))}
          <Text style="code.md">link</Text>
          {STATES.map((s) =>
            s.name === "disabled" ? (
              <Text key={s.name} style="body.sm" color="subtle">none</Text>
            ) : (
              <Pinned key={s.name} attrs={s.attrs}>
                <Link label="Billing" href="#components" />
              </Pinned>
            ),
          )}
        </div>
      </Stack>
    </Surface>
  )
}

const TONES = [
  { tone: "error", email: "Enter a valid email address", notes: "Keep it under 200 characters", plan: "Pick a plan to continue", updates: "Required to finish signing up", billing: "Choose how often to pay" },
  { tone: "success", email: "Email verified", notes: "Draft saved", plan: "Plan available in your region", updates: "Subscribed", billing: "Yearly saves two months" },
  { tone: "info", email: "We only use this for receipts", notes: "Markdown is supported", plan: "You can change this later", updates: "About one email a month", billing: "Billed on the first of the month" },
] as const

function Messages() {
  const plans = [{ value: "free", label: "Free" }, { value: "pro", label: "Pro" }]
  return (
    <Surface border padding="lg" radius="md">
      <Stack gap="lg">
        <Stack gap="2xs">
          <Text style="heading.md" level={2}>Messages</Text>
          <Text style="body.sm" color="muted">
            Every field takes one message: error (red, marks the field invalid), success (green) or info (blue). Its icon comes before the text, and it replaces the description while shown. Only an error turns the stroke red.
          </Text>
        </Stack>
        <div className="msg-grid">
          {TONES.map((t) => (
            <Stack key={t.tone} gap="md">
              <Text style="label.sm" color="muted">{t.tone}</Text>
              <TextField label="Email" defaultValue="ana@example" message={{ tone: t.tone, text: t.email }} />
              <TextArea label="Notes" rows={2} maxLength={200} message={{ tone: t.tone, text: t.notes }} />
              <Select label="Plan" options={plans} message={{ tone: t.tone, text: t.plan }} />
              <Checkbox label="Email me updates" message={{ tone: t.tone, text: t.updates }} />
              <RadioGroup label="Billing" options={[{ value: "m", label: "Monthly" }, { value: "y", label: "Yearly" }]} message={{ tone: t.tone, text: t.billing }} />
            </Stack>
          ))}
        </div>
      </Stack>
    </Surface>
  )
}

function Composed() {
  return (
    <Surface border padding="lg" radius="md" shadow="raised" background="raised">
      <Stack gap="lg">
        <Stack gap="2xs">
          <Text style="heading.md" level={2}>Composed: a screen spec</Text>
          <Text style="body.sm" color="muted">
            Rendered from examples/screens/account-settings.json, the same JSON that dna validate checks and the native renderer draws.
          </Text>
        </Stack>
        {renderSpec(accountSettings.root as ExampleNode)}
      </Stack>
    </Surface>
  )
}

type Page = "foundations" | "components"
const pageFromHash = (): Page => (location.hash === "#components" ? "components" : "foundations")

function Gallery() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark")
  const [page, setPage] = useState<Page>(pageFromHash)
  const [theme, setTheme] = useState<ThemeName>(defaultTheme)
  const pick = (next: ThemeName) => {
    document.documentElement.dataset.dnaTheme = next
    setTheme(next)
  }
  const toggle = () => {
    document.documentElement.dataset.theme = dark ? "light" : "dark"
    setDark(!dark)
  }
  const go = (next: Page) => {
    setPage(next)
    history.replaceState(null, "", `#${next}`)
  }
  return (
    <div className="dna-gallery">
      <Stack gap="xl">
        <Stack direction="row" justify="between" align="center" gap="md" wrap>
          <Stack gap="2xs">
            <Text style="heading.lg" level={1}>DNA</Text>
            <Text style="body.sm" color="muted">
              {page === "foundations"
                ? `Theme ${theme}. The atoms: every token components are built from.`
                : `Theme ${theme}. Every example from every contract, rendered by @dna/web.`}
            </Text>
          </Stack>
          <Button label={dark ? "Light mode" : "Dark mode"} iconStart={dark ? "eye" : "eye-off"} onPress={toggle} />
        </Stack>
        <Stack direction="row" justify="between" gap="md" wrap>
          <Stack direction="row" gap="xs">
            <Button label="Foundations" variant={page === "foundations" ? "primary" : "secondary"} onPress={() => go("foundations")} />
            <Button label="Components" variant={page === "components" ? "primary" : "secondary"} onPress={() => go("components")} />
          </Stack>
          <Stack direction="row" gap="xs" align="center">
            <Text style="label.md" color="muted">Theme</Text>
            {themeTokens.map((name) => (
              <Button key={name} label={name} variant={theme === name ? "primary" : "secondary"} onPress={() => pick(name)} />
            ))}
          </Stack>
        </Stack>
        {page === "foundations" ? (
          <Foundations theme={theme} mode={dark ? "dark" : "light"} />
        ) : (
          <>
            <States />
            <Messages />
            <Composed />
            {Object.entries(catalog).map(([name, contract]) => (
              <Entry key={name} name={name} contract={contract as Contract} />
            ))}
          </>
        )}
      </Stack>
    </div>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Gallery />
  </StrictMode>,
)
