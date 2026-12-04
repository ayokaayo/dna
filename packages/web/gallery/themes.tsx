/**
 * Themes: a theme is a handful of macro parameters. This tab edits them live,
 * through the same generator and CSS emitter as the build, previews the result
 * on real components, and saves, applies and deletes named themes.
 */
import { compileLive, ICON_WEIGHTS, type IconWeight, type LiveTheme, type ThemeParamsInput } from "@dna/tokens/studio"
import zeroParams from "../../tokens/src/themes/zero.theme.json"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import accountSettings from "../../../examples/screens/account-settings.json"
import { catalog, type ExampleNode } from "@dna/contracts"
import {
  Badge, Button, Checkbox, Icon, IconStyle, Link, RadioGroup, Select, Stack, Surface, Switch, Text, TextField, renderSpec,
} from "../src/index.ts"
import { MessageBody, messageLine } from "../src/lib/field-message.tsx"
import type { SavedTheme, ThemeStore } from "./theme-store.ts"

export type Params = {
  name: string
  description?: string
  color: {
    neutralHue: number
    neutralChroma: number
    master: string | null
    harmony: number
    vividness: number
    minContrast: number
    accent: "brand" | "neutral"
    text: "crisp" | "soft"
    strokes: "soft" | "minimum" | "strong"
    status?: Record<string, string>
  }
  type: { text: string[]; heading: string[]; code: string[]; baseSize: number; ratio: number; tracking?: number; weights: Weights }
  space: { base: number; density: number }
  shape: { radius: number; depth: number; stroke: number }
  motion: { speed: number; intensity: number }
  icons: { weight: IconWeight }
}
type Weights = { regular: number; medium: number; semibold: number; bold: number }

const WEIGHTS = {
  light: { regular: 400, medium: 400, semibold: 500, bold: 600 },
  // Theme zero's: medium labels and semibold headings, with bold no heavier than semibold.
  balanced: { regular: 400, medium: 500, semibold: 600, bold: 600 },
  regular: { regular: 400, medium: 500, semibold: 600, bold: 700 },
  heavy: { regular: 400, medium: 600, semibold: 700, bold: 800 },
} satisfies Record<string, Weights>
const clone = <T,>
(x: T): T => JSON.parse(JSON.stringify(x)) as T

/** Fills every default, so a control always has a value to show. */
export function withDefaults(p: ThemeParamsInput | Params): Params {
  const x = p as unknown as {
    name?: string
    description?: string
    color?: Partial<Params["color"]>
    type?: Partial<Params["type"]>
    space?: Partial<Params["space"]>
    shape?: Partial<Params["shape"]>
    motion?: Partial<Params["motion"]>
    icons?: Partial<Params["icons"]>
  }
  return {
    name: x.name ?? "untitled",
    ...(x.description !== undefined && { description: x.description }),
    color: {
      neutralHue: 0, neutralChroma: 0, master: null, harmony: 0.6, vividness: 1, minContrast: 4.5,
      accent: "brand", text: "crisp", strokes: "minimum", ...x.color,
    },
    type: { ...(x.type as Params["type"]), weights: x.type?.weights ?? WEIGHTS.regular },
    space: { base: 4, density: 1, ...x.space },
    shape: { radius: 0, depth: 0.5, stroke: 1, ...x.shape },
    motion: { speed: 1, intensity: 1, ...x.motion },
    icons: { weight: "regular", ...x.icons },
  }
}

export const ZERO = withDefaults(zeroParams as ThemeParamsInput)

// ---------------------------------------------------------------------------
// Fonts. Google Fonts only, so the published gallery can load them. Native apps bundle their own files.

const MONO = ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"]
const SANS = ["system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"]
const SERIF = ["Georgia", "Times New Roman", "serif"]
export const FONTS: Array<{ name: string; fallback: string[]; mono?: true }> = [
  { name: "IBM Plex Mono", fallback: MONO, mono: true },
  { name: "JetBrains Mono", fallback: MONO, mono: true },
  { name: "IBM Plex Sans", fallback: SANS },
  { name: "Inter", fallback: SANS },
  { name: "DM Sans", fallback: SANS },
  { name: "Space Grotesk", fallback: SANS },
  { name: "Manrope", fallback: SANS },
  { name: "Source Serif 4", fallback: SERIF },
  { name: "Fraunces", fallback: SERIF },
]
const stackOf = (name: string) => [name, ...(FONTS.find((f) => f.name === name)?.fallback ?? SANS)]
const fontOf = (stack: string[]) => stack[0] ?? "IBM Plex Mono"

/** Adds a Google Fonts stylesheet for each family in use, once. */
export function useFonts(families: string[]) {
  const key = [...new Set(families)].sort().join("|")
  useEffect(() => {
    for (const family of key.split("|")) {
      if (!FONTS.some((f) => f.name === family)) continue
      const id = `gf-${family.replaceAll(" ", "-")}`
      if (document.getElementById(id)) continue
      const link = document.createElement("link")
      link.id = id
      link.rel = "stylesheet"
      link.href = `https://fonts.googleapis.com/css2?family=${family.replaceAll(" ", "+")}:wght@400;500;600;700;800&display=swap`
      document.head.appendChild(link)
    }
  }, [key])
}

// ---------------------------------------------------------------------------
// Macro presets

type WeightName = keyof typeof WEIGHTS
const weightName = (w: Weights): WeightName =>
  (Object.entries(WEIGHTS).find(([, v]) => v.medium === w.medium && v.semibold === w.semibold && v.bold === w.bold)?.[0] as WeightName | undefined) ?? "regular"

type Recipe = { name: string; purpose: string; apply: (p: Params) => Params }
const fonts = (text: string, heading = text): Pick<Params["type"], "text" | "heading" | "code"> => ({
  text: stackOf(text),
  heading: stackOf(heading),
  code: FONTS.find((f) => f.name === text)?.mono ? stackOf(text) : stackOf("IBM Plex Mono"),
})

/** Starting points that move many controls at once. Each is a full theme, so results don't depend on what came before. */
export const RECIPES: Recipe[] = [
  { name: "Zero", purpose: "The house theme", apply: () => clone(ZERO) },
  {
    name: "Soft",
    purpose: "Friendly consumer app",
    apply: () => withDefaults({
      ...clone(ZERO), name: "soft", icons: { weight: "regular" },
      color: { ...ZERO.color, neutralHue: 60, neutralChroma: 0.006, text: "crisp" },
      type: { ...ZERO.type, ...fonts("Inter"), baseSize: 15, ratio: 1.2, weights: WEIGHTS.regular },
      space: { base: 4, density: 1.1 },
      shape: { radius: 10, depth: 0.7, stroke: 1 },
      motion: { speed: 1, intensity: 1.2 },
    }),
  },
  {
    name: "Brutal",
    purpose: "Loud, flat, heavy strokes",
    apply: () => withDefaults({
      ...clone(ZERO), name: "brutal", icons: { weight: "bold" },
      color: { ...ZERO.color, text: "crisp", strokes: "strong", accent: "neutral" },
      type: { ...ZERO.type, ...fonts("Space Grotesk"), baseSize: 16, ratio: 1.3, weights: WEIGHTS.heavy },
      shape: { radius: 0, depth: 0, stroke: 2 },
      motion: { speed: 1.5, intensity: 0 },
    }),
  },
  {
    name: "Brand",
    purpose: "Product UI on a brand colour",
    apply: () => withDefaults({
      ...clone(ZERO), name: "brand", icons: { weight: "duotone" },
      color: { ...ZERO.color, master: "#2f6fde", accent: "brand", harmony: 0.6, text: "crisp" },
      type: { ...ZERO.type, ...fonts("DM Sans"), baseSize: 15, ratio: 1.2, weights: WEIGHTS.regular },
      shape: { radius: 6, depth: 0.5, stroke: 1 },
    }),
  },
  {
    name: "Editorial",
    purpose: "Reading and publishing",
    apply: () => withDefaults({
      ...clone(ZERO), name: "editorial", icons: { weight: "light" },
      color: { ...ZERO.color, neutralHue: 70, neutralChroma: 0.01, text: "crisp" },
      type: { ...ZERO.type, ...fonts("IBM Plex Sans", "Source Serif 4"), baseSize: 16, ratio: 1.33, weights: WEIGHTS.regular },
      shape: { radius: 2, depth: 0.2, stroke: 1 },
      motion: { speed: 0.8, intensity: 0.6 },
    }),
  },
  {
    name: "Dense",
    purpose: "Data-heavy tools",
    apply: () => withDefaults({
      ...clone(ZERO), name: "dense", icons: { weight: "regular" },
      type: { ...ZERO.type, ...fonts("IBM Plex Sans"), baseSize: 13, ratio: 1.12, weights: WEIGHTS.regular },
      space: { base: 4, density: 0.8 },
      shape: { radius: 3, depth: 0.3, stroke: 1 },
      motion: { speed: 1.4, intensity: 0.5 },
    }),
  },
]

// ---------------------------------------------------------------------------
// Compilation

export const NAME = /^[a-z][a-z0-9-]*$/

/** Compiles a theme, or returns the generator's reason it cannot be made readable. */
export function tryCompile(p: Params, scope: string): { ok: true; live: LiveTheme } | { ok: false; error: string } {
  try {
    return { ok: true, live: compileLive({ ...p, name: NAME.test(p.name) ? p.name : "untitled" } as ThemeParamsInput, scope) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/** The theme file in src/themes form: only what differs from the generator's defaults is worth reading, but all of it is valid. */
export const themeJson = (p: Params) => JSON.stringify(p, null, 2) + "\n"

// ---------------------------------------------------------------------------
// Controls. Sliders and the colour well are gallery-only: DNA has no slider yet.

function Slider(props: { label: string; value: number; min: number; max: number; step: number; format?: (n: number) => string; onChange: (n: number) => void; hint?: string }) {
  const id = `sl-${props.label.replaceAll(" ", "-").toLowerCase()}`
  return (
    <div className="th-slider">
      <div className="th-slider-head">
        <label htmlFor={id}>
          <Text style="label.md">{props.label}</Text>
        </label>
        <Text style="code.md" color="muted">{props.format ? props.format(props.value) : String(props.value)}</Text>
      </div>
      <input id={id} type="range" min={props.min} max={props.max} step={props.step} value={props.value} onChange={(e) => props.onChange(Number(e.target.value))} />
      {props.hint && <Text style="body.sm" color="muted">{props.hint}</Text>}
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack gap="md">
      <Text style="heading.sm" level={3}>{title}</Text>
      {children}
    </Stack>
  )
}

const fixed = (d: number) => (n: number) => n.toFixed(d)

function Controls({ p, set }: { p: Params; set: (f: (p: Params) => Params) => void }) {
  const fontOptions = FONTS.map((f) => ({ value: f.name, label: f.name }))
  const hasBrand = p.color.master !== null
  return (
    <Stack gap="xl">
      <Group title="Colour">
        <Switch
          label="Brand colour"
          description="Becomes the brand scale and pulls every other colour towards it."
          defaultSelected={hasBrand}
          onChange={(on) => set((x) => ({ ...x, color: { ...x.color, master: on ? (x.color.master ?? "#2f6fde") : null } }))}
        />
        {hasBrand && (
          <div className="th-well">
            <input
              aria-label="Brand colour value"
              type="color"
              value={p.color.master!}
              onChange={(e) => {
                const master = e.target.value
                set((x) => ({ ...x, color: { ...x.color, master } }))
              }}
            />
            <Text style="code.md">{p.color.master}</Text>
          </div>
        )}
        <RadioGroup
          label="Primary and focus"
          orientation="horizontal"
          options={[
            { value: "brand", label: "Brand", isDisabled: !hasBrand },
            { value: "neutral", label: "Grey" },
          ]}
          defaultValue={hasBrand ? p.color.accent : "neutral"}
          {...(!hasBrand && { description: "Grey until a brand colour is set." })}
          onChange={(v) => set((x) => ({ ...x, color: { ...x.color, accent: v as Params["color"]["accent"] } }))}
        />
        {hasBrand && <Slider label="Harmony" value={p.color.harmony} min={0} max={1} step={0.05} format={fixed(2)} hint="How far the palette leans towards the brand colour." onChange={(n) => set((x) => ({ ...x, color: { ...x.color, harmony: n } }))} />}
        <Slider label="Vividness" value={p.color.vividness} min={0} max={1.5} step={0.05} format={(n) => `${n.toFixed(2)}×`} hint="Saturation of every status and palette colour." onChange={(n) => set((x) => ({ ...x, color: { ...x.color, vividness: n } }))} />
        <Slider label="Grey tint" value={p.color.neutralChroma} min={0} max={0.03} step={0.001} format={fixed(3)} hint="0 is pure grey." onChange={(n) => set((x) => ({ ...x, color: { ...x.color, neutralChroma: n } }))} />
        {p.color.neutralChroma > 0 && <Slider label="Grey hue" value={p.color.neutralHue} min={0} max={360} step={1} format={(n) => `${n}°`} onChange={(n) => set((x) => ({ ...x, color: { ...x.color, neutralHue: n } }))} />}
        <RadioGroup
          label="Text"
          orientation="horizontal"
          options={[{ value: "crisp", label: "Crisp" }, { value: "soft", label: "Soft" }]}
          defaultValue={p.color.text}
          onChange={(v) => set((x) => ({ ...x, color: { ...x.color, text: v as Params["color"]["text"] } }))}
        />
        <RadioGroup
          label="Control strokes"
          orientation="horizontal"
          description="Soft is a hairline at rest on a grey field; minimum is the lightest grey that keeps 3:1."
          options={[{ value: "soft", label: "Soft" }, { value: "minimum", label: "Minimum" }, { value: "strong", label: "Strong" }]}
          defaultValue={p.color.strokes}
          onChange={(v) => set((x) => ({ ...x, color: { ...x.color, strokes: v as Params["color"]["strokes"] } }))}
        />
        <RadioGroup
          label="Text contrast target"
          orientation="horizontal"
          options={[{ value: "4.5", label: "AA 4.5:1" }, { value: "7", label: "AAA 7:1" }]}
          defaultValue={String(p.color.minContrast >= 7 ? 7 : 4.5)}
          onChange={(v) => set((x) => ({ ...x, color: { ...x.color, minContrast: Number(v) } }))}
        />
      </Group>
      <Group title="Type">
        <Select label="Text font" options={fontOptions} defaultValue={fontOf(p.type.text)} onChange={(v) => set((x) => ({ ...x, type: { ...x.type, ...fonts(v, fontOf(x.type.heading) === fontOf(x.type.text) ? v : fontOf(x.type.heading)) } }))} />
        <Select label="Heading font" options={fontOptions} defaultValue={fontOf(p.type.heading)} onChange={(v) => set((x) => ({ ...x, type: { ...x.type, heading: stackOf(v) } }))} />
        <Slider label="Text size" value={p.type.baseSize} min={12} max={20} step={1} format={(n) => `${n}px`} onChange={(n) => set((x) => ({ ...x, type: { ...x.type, baseSize: n } }))} />
        <Slider label="Scale" value={p.type.ratio} min={1.05} max={1.5} step={0.01} format={(n) => `${n.toFixed(2)}×`} hint="How much larger each heading step is." onChange={(n) => set((x) => ({ ...x, type: { ...x.type, ratio: n } }))} />
        <RadioGroup
          label="Weight"
          orientation="horizontal"
          options={[{ value: "light", label: "Light" }, { value: "balanced", label: "Balanced" }, { value: "regular", label: "Regular" }, { value: "heavy", label: "Heavy" }]}
          defaultValue={weightName(p.type.weights)}
          onChange={(v) => set((x) => ({ ...x, type: { ...x.type, weights: WEIGHTS[v as WeightName] } }))}
        />
      </Group>
      <Group title="Shape">
        <Slider label="Corners" value={p.shape.radius} min={0} max={16} step={1} format={(n) => `${n}px`} hint="Medium radius; small and large scale from it. Avatars and switches stay round." onChange={(n) => set((x) => ({ ...x, shape: { ...x.shape, radius: n } }))} />
        <Slider label="Stroke width" value={p.shape.stroke} min={1} max={3} step={1} format={(n) => `${n}px`} hint="Every control edge and border. Focus adds 1px." onChange={(n) => set((x) => ({ ...x, shape: { ...x.shape, stroke: n } }))} />
        <Slider label="Shadows" value={p.shape.depth} min={0} max={1} step={0.05} format={fixed(2)} hint="0 is flat." onChange={(n) => set((x) => ({ ...x, shape: { ...x.shape, depth: n } }))} />
      </Group>
      <Group title="Space">
        <Slider label="Density" value={p.space.density} min={0.75} max={1.5} step={0.05} format={(n) => `${n.toFixed(2)}×`} hint="Spacing and control heights together." onChange={(n) => set((x) => ({ ...x, space: { ...x.space, density: n } }))} />
      </Group>
      <Group title="Icons">
        <RadioGroup
          label="Icon style"
          orientation="horizontal"
          options={ICON_WEIGHTS.map((w) => ({ value: w, label: w[0]!.toUpperCase() + w.slice(1) }))}
          defaultValue={p.icons.weight}
          onChange={(v) => set((x) => ({ ...x, icons: { weight: v as IconWeight } }))}
        />
        <IconStyle weight={p.icons.weight}>
          <Stack direction="row" gap="sm" wrap>
            {(["home", "search", "bell", "heart", "settings", "user", "check-circle", "alert-triangle"] as const).map((n) => (
              <Icon key={n} name={n} size="lg" />
            ))}
          </Stack>
        </IconStyle>
      </Group>
      <Group title="Motion">
        <Slider label="Speed" value={p.motion.speed} min={0} max={3} step={0.1} format={(n) => (n === 0 ? "off" : `${n.toFixed(1)}×`)} onChange={(n) => set((x) => ({ ...x, motion: { ...x.motion, speed: n } }))} />
        <Slider label="Movement" value={p.motion.intensity} min={0} max={2} step={0.1} format={(n) => `${n.toFixed(1)}×`} hint="How far things scale and slide. 0 keeps fades only." onChange={(n) => set((x) => ({ ...x, motion: { ...x.motion, intensity: n } }))} />
      </Group>
    </Stack>
  )
}

// ---------------------------------------------------------------------------
// Preview: real components, under the draft theme.

function Preview() {
  return (
    <Stack gap="lg">
      <Stack gap="2xs">
        <Text style="heading.lg" level={3}>Weekly report</Text>
        <Text style="body.md" color="muted">Every control below is the real component, drawn with the draft theme.</Text>
      </Stack>
      <Stack direction="row" gap="xs" wrap>
        <Button label="Publish" />
        <Button label="Preview" variant="secondary" iconStart="eye" />
        <Button label="Cancel" variant="tertiary" />
        <Button label="Delete" variant="danger" iconStart="trash" />
      </Stack>
      <Stack direction="row" gap="xs" wrap align="center">
        <Badge label="Draft" />
        <Badge label="Live" tone="success" />
        <Badge label="Review" tone="warning" />
        <Badge label="Failed" tone="danger" />
        <Link label="View history" href="#themes" />
      </Stack>
      <TextField label="Title" defaultValue="Q3 numbers" message={{ tone: "success", text: "Title is available" }} />
      <TextField label="Owner email" defaultValue="vinna@" message={{ tone: "error", text: "Enter a valid email address" }} />
      <Select label="Audience" options={[{ value: "team", label: "Team" }, { value: "all", label: "Everyone" }]} defaultValue="team" />
      <Stack direction="row" gap="lg" wrap>
        <Checkbox label="Notify subscribers" defaultSelected />
        <Switch label="Auto-publish" defaultSelected />
      </Stack>
      {renderSpec(accountSettings.root as ExampleNode)}
      <BlocPreview />
    </Stack>
  )
}

/** The roster and planning pieces, from their own first examples, so they are judged under the draft theme too. */
function BlocPreview() {
  const ex = (name: "RosterGrid" | "BarChart" | "Sparkline" | "Calendar" | "CanvasNode", i = 0): ExampleNode => ({
    type: name,
    props: catalog[name].examples[i]!.props as Record<string, unknown>,
  })
  return (
    <Stack gap="md">
      <Text style="heading.md" level={3}>Roster and planning</Text>
      {renderSpec(ex("RosterGrid"))}
      <Stack direction="row" gap="lg" wrap align="end">
        {renderSpec(ex("BarChart"))}
        {renderSpec(ex("Sparkline"))}
      </Stack>
      <Stack direction="row" gap="lg" wrap align="start">
        {renderSpec(ex("Calendar"))}
        {renderSpec(ex("CanvasNode"))}
        {renderSpec(ex("CanvasNode", 2))}
      </Stack>
    </Stack>
  )
}

// ---------------------------------------------------------------------------

export function Themes(props: {
  store: ThemeStore
  saved: SavedTheme[]
  active: string
  onApply: (name: string) => void
  draft: Params
  setDraft: (f: (p: Params) => Params) => void
  revision: number
  load: (p: Params) => void
}) {
  const { draft, setDraft } = props
  const result = useMemo(() => tryCompile(draft, "studio"), [draft])
  const lastGood = useRef<LiveTheme | null>(null)
  if (result.ok) lastGood.current = result.live
  const live = lastGood.current
  const suggest = (p: Params) => (p.name === "zero" ? "my-theme" : p.name)
  const [name, setName] = useState(suggest(draft))
  const [confirming, setConfirming] = useState<string | null>(null)
  const [note, setNote] = useState<{ tone: "success" | "error" | "info"; text: string } | null>(null)
  useEffect(() => setName(suggest(draft)), [props.revision])
  useFonts([...draft.type.text.slice(0, 1), ...draft.type.heading.slice(0, 1)])

  const nameOk = NAME.test(name) && name !== "zero"
  const save = async () => {
    if (!nameOk || !result.ok) return
    const params = { ...draft, name }
    try {
      await props.store.save({ name, params: params as ThemeParamsInput, savedAt: Date.now() })
      setDraft(() => params)
      setNote({ tone: "success", text: props.store.kind === "shared" ? `Saved "${name}" for everyone with this link` : `Saved "${name}" in this browser` })
    } catch (e) {
      setNote({ tone: "error", text: `Could not save: ${e instanceof Error ? e.message : String(e)}` })
    }
  }
  const remove = async (n: string) => {
    if (confirming !== n) return setConfirming(n)
    setConfirming(null)
    // Step off the theme first, so nothing points at it once it is gone.
    if (props.active === n) props.onApply("zero")
    try {
      await props.store.remove(n)
      setNote({ tone: "info", text: `Deleted "${n}"` })
    } catch (e) {
      setNote({ tone: "error", text: `Could not delete: ${e instanceof Error ? e.message : String(e)}` })
    }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(themeJson({ ...draft, name: nameOk ? name : draft.name }))
      setNote({ tone: "success", text: `Copied. Save it as packages/tokens/src/themes/${nameOk ? name : draft.name}.theme.json` })
    } catch {
      setNote({ tone: "error", text: "This browser blocked the clipboard" })
    }
  }

  return (
    <Stack gap="xl">
      <Surface border padding="lg" radius="md">
        <Stack gap="lg">
          <Stack gap="2xs">
            <Text style="heading.md" level={2}>Start from</Text>
            <Text style="body.sm" color="muted">Each starting point sets every control at once. Then fine-tune below.</Text>
          </Stack>
          <div className="th-recipes">
            {RECIPES.map((r) => (
              <button key={r.name} type="button" className="th-recipe" onClick={() => props.load(r.apply(draft))}>
                <Text style="label.md">{r.name}</Text>
                <Text style="body.sm" color="muted">{r.purpose}</Text>
              </button>
            ))}
          </div>
        </Stack>
      </Surface>

      <div className="th-layout">
        <Surface border padding="lg" radius="md">
          <Controls key={props.revision} p={draft} set={setDraft} />
        </Surface>
        <div className="th-side">
          <div data-dna-theme="studio" className="th-preview">
            <IconStyle weight={draft.icons.weight}>
              <Preview />
            </IconStyle>
          </div>
          {result.ok ? (
            <Text style="body.sm" color="muted">
              {`${result.live.generated.contrast.length} contrast checks pass in light and dark.`}
            </Text>
          ) : (
            <p role="alert" className={messageLine("error")}>
              <MessageBody message={{ tone: "error", text: `Not readable, showing the last readable version. ${result.error}` }} />
            </p>
          )}
        </div>
      </div>

      <Surface border padding="lg" radius="md">
        <Stack gap="lg">
          <Stack gap="2xs">
            <Text style="heading.md" level={2}>Saved themes</Text>
            <Text style="body.sm" color="muted">
              {props.store.kind === "shared"
                ? "Saved here, every theme is visible to everyone with this link, and Claude can read it back into the repo."
                : "Saved in this browser only. On the published gallery, themes are shared with everyone who has the link."}
            </Text>
          </Stack>
          <div className="th-save-row">
            <div className="th-name">
              <TextField
                label="Name"
                defaultValue={suggest(draft)}
                key={props.revision}
                description="Lowercase letters, numbers and dashes."
                {...(!nameOk && name.length > 0 && { message: { tone: "error" as const, text: name === "zero" ? "Zero is the house theme; pick another name" : "Use lowercase letters, numbers and dashes" } })}
                onChange={setName}
              />
            </div>
            <span className="th-save-actions">
              <Button label="Save" iconStart="check" isDisabled={!nameOk || !result.ok} onPress={save} />
              <Button label="Copy JSON" variant="secondary" iconStart="copy" onPress={copy} />
            </span>
          </div>
          {note && (
            <p role="status" className={messageLine(note.tone)}>
              <MessageBody message={note} />
            </p>
          )}
          <div className="th-saved">
            <SavedRow name="zero" detail="House theme, from the repo" active={props.active === "zero"} onEdit={() => props.load(clone(ZERO))} onApply={() => props.onApply("zero")} />
            {props.saved.map((t) => (
              <SavedRow
                key={t.name}
                name={t.name}
                detail={`Saved ${new Date(t.savedAt).toLocaleString()}`}
                active={props.active === t.name}
                onEdit={() => props.load(withDefaults(t.params))}
                onApply={() => props.onApply(t.name)}
                onDelete={() => remove(t.name)}
                confirming={confirming === t.name}
              />
            ))}
          </div>
        </Stack>
      </Surface>
      {live && <style>{live.css}</style>}
    </Stack>
  )
}

function SavedRow(props: { name: string; detail: string; active: boolean; onEdit: () => void; onApply: () => void; onDelete?: () => void; confirming?: boolean }) {
  return (
    <div className="th-row">
      <Stack gap="2xs">
        <Stack direction="row" gap="xs" align="center">
          <Text style="label.md">{props.name}</Text>
          {props.active && <Badge label="In use" tone="success" />}
        </Stack>
        <Text style="body.sm" color="muted">{props.detail}</Text>
      </Stack>
      <Stack direction="row" gap="xs" wrap>
        <Button label="Edit" variant="tertiary" iconStart="pencil" onPress={props.onEdit} />
        <Button label={props.active ? "In use" : "Use"} variant="secondary" isDisabled={props.active} onPress={props.onApply} />
        {props.onDelete && (
          <Button label={props.confirming ? "Confirm delete" : "Delete"} variant={props.confirming ? "danger" : "tertiary"} iconStart="trash" onPress={props.onDelete} />
        )}
      </Stack>
    </div>
  )
}

/** Gallery-only layout rules for this tab. */
export const themesCss = `
.th-layout { display: grid; grid-template-columns: minmax(0, 20rem) minmax(0, 1fr); gap: var(--dna-space-lg); align-items: start; }
@media (max-width: 760px) { .th-layout { grid-template-columns: minmax(0, 1fr); } }
.th-side { display: flex; flex-direction: column; gap: var(--dna-space-sm); position: sticky; top: var(--dna-space-md); min-width: 0; }
@media (max-width: 760px) { .th-side { position: static; } }
.th-preview { padding: var(--dna-space-xl); background: var(--dna-color-bg-canvas); color: var(--dna-color-fg-default); font-family: var(--dna-text-body-md-font-family); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-lg); min-width: 0; }
.th-slider { display: flex; flex-direction: column; gap: var(--dna-space-2xs); }
.th-slider-head { display: flex; justify-content: space-between; align-items: baseline; gap: var(--dna-space-sm); }
.th-slider input[type=range] { width: 100%; margin: 0; accent-color: var(--dna-color-bg-accent-focus); }
.th-well { display: flex; align-items: center; gap: var(--dna-space-sm); }
.th-well input[type=color] { inline-size: var(--dna-size-control-md); block-size: var(--dna-size-control-md); padding: 0; border: var(--dna-border-width-default) solid var(--dna-color-border-control); background: none; }
/* Six starting points: one row when there is room, then three by two, then two by three, never an orphan. */
.th-recipes { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: var(--dna-space-xs); }
@media (max-width: 1280px) { .th-recipes { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 560px) { .th-recipes { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.th-recipe { display: flex; flex-direction: column; gap: 2px; text-align: start; padding: var(--dna-space-sm); background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-md); color: inherit; cursor: pointer; font: inherit; transition: background-color var(--dna-duration-fast) var(--dna-easing-standard), border-color var(--dna-duration-fast) var(--dna-easing-standard); }
.th-recipe:hover { border-color: var(--dna-color-border-control-hover); background: var(--dna-color-bg-canvas); }
.th-recipe:focus-visible { outline: none; border-color: var(--dna-color-border-focus); box-shadow: inset 0 0 0 1px var(--dna-color-border-focus); }
/* The buttons line up with the name field's box, not with its label or the hint under it. */
.th-save-row { display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--dna-space-xs); }
.th-name { flex: 1 1 14rem; min-width: 0; }
.th-save-actions { display: flex; gap: var(--dna-space-xs); margin-top: calc(var(--dna-text-label-md-font-size) * var(--dna-text-label-md-line-height) + var(--dna-space-2xs)); }
.th-saved { display: flex; flex-direction: column; }
.th-row { display: flex; justify-content: space-between; align-items: center; gap: var(--dna-space-md); flex-wrap: wrap; padding-block: var(--dna-space-sm); border-top: var(--dna-border-width-default) solid var(--dna-color-border-default); }
`
