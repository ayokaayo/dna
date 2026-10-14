/**
 * Foundations: every atom-level token, read from the resolved theme file so
 * the page cannot drift from what components use. Swatches and samples are
 * drawn with the token's CSS variable; the numbers beside them come from the
 * same resolved values.
 */
import resolved from "@dna/tokens/resolved.json"
import type { ReactNode } from "react"
import { ICON_NAMES } from "@dna/contracts"
import { Button, Dialog, DialogTrigger, Icon, Stack, Text } from "../src/index.ts"

type Dim = { value: number; unit: string }
type Typo = { fontFamily: string[]; fontSize: Dim; fontWeight: number; lineHeight: number; letterSpacing: Dim }
interface Token { name: string; type: string; value: unknown; aliasOf?: string }
interface Contrast { mode: string; role: string; against: string; ratio: number; min: number }
export interface ThemeFile {
  params: { name: string; description: string }
  shared: Token[]
  modes: Record<"light" | "dark", Token[]>
  contrast: Contrast[]
}

export const themes = (resolved as unknown as { themes: Record<string, ThemeFile> }).themes

const v = (name: string) => `var(--dna-${name.replaceAll(".", "-")})`
const dim = (d: Dim) => `${d.value}${d.unit}`
const hex = (t: Token) => (t.value as { hex: string }).hex

const SECTIONS = [
  { id: "type", title: "Type" },
  { id: "color", title: "Colour" },
  { id: "space", title: "Space and shape" },
  { id: "motion", title: "Motion" },
  { id: "icons", title: "Icons" },
] as const

function Section({ id, title, intro, count, children }: { id: string; title: string; intro: string; count?: number; children: ReactNode }) {
  return (
    <section id={`el-${id}`} className="fd-sec">
      <div className="lib-layer-head">
        <Text style="heading.md" level={2}>{title}</Text>
        {count !== undefined && <span className="lib-count">{count}</span>}
        <Text style="body.sm" color="muted">{intro}</Text>
      </div>
      {children}
    </section>
  )
}

function Sub({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="fd-sub">
      <span className="fd-sub-title">{title}</span>
      {children}
    </div>
  )
}

/** A compact scale: token, value and sample on one line, rows ruled lightly. */
function Scale({ children }: { children: ReactNode }) {
  return <div className="fd-scale">{children}</div>
}

function Step({ name, value, children }: { name: string; value: string; children?: ReactNode }) {
  return (
    <div className="fd-step-row">
      <span className="fd-name">{name}</span>
      <span className="fd-value">{value}</span>
      <span className="fd-sample">{children}</span>
    </div>
  )
}

/** A tile: the sample on a stage, then the token name and its value. */
function Tile({ name, value, children, stage }: { name: string; value: string; children: ReactNode; stage?: "plain" | "canvas" }) {
  return (
    <div className="fd-tile">
      <div className="fd-tile-stage" data-stage={stage ?? "canvas"}>{children}</div>
      <div className="fd-tile-meta">
        <span className="fd-name">{name}</span>
        <span className="fd-value">{value}</span>
      </div>
    </div>
  )
}

function Type({ t }: { t: ThemeFile }) {
  const by = (prefix: string) => t.shared.filter((x) => x.name.startsWith(prefix))
  const styles = by("text.")
  return (
    <Section id="type" title="Type" intro="Primitives first (families, sizes, weights, line heights), then the named text styles built from them. Components only ever use the named styles.">
      <Sub title="Families">
        <div className="fd-tiles" data-size="lg">
          {by("font.family.").map((f) => (
            <Tile key={f.name} name={f.name} value={(f.value as string[])[0]!} stage="plain">
              <span className="fd-family" style={{ fontFamily: v(f.name) }}>
                <span className="fd-family-aa">Aa</span>
                <span className="fd-family-set">ABCDEFGHIJKLM abcdefghijklm 0123456789</span>
              </span>
            </Tile>
          ))}
        </div>
      </Sub>
      <div className="fd-cols">
        <Sub title="Sizes">
          <Scale>
            {by("font.size.").map((f) => (
              <Step key={f.name} name={f.name.slice("font.size.".length)} value={dim(f.value as Dim)}>
                <span style={{ fontFamily: v("font.family.text"), fontSize: v(f.name), lineHeight: 1.2 }}>Settings</span>
              </Step>
            ))}
          </Scale>
        </Sub>
        <Stack gap="lg">
          <Sub title="Weights">
            <Scale>
              {by("font.weight.").map((f) => (
                <Step key={f.name} name={f.name.slice("font.weight.".length)} value={String(f.value)}>
                  <span style={{ fontFamily: v("font.family.text"), fontSize: v("font.size.lg"), fontWeight: v(f.name) }}>Save changes</span>
                </Step>
              ))}
            </Scale>
          </Sub>
          <Sub title="Line heights">
            <div className="fd-tiles" data-size="sm">
              {by("font.line-height.").map((f) => (
                <Tile key={f.name} name={f.name.slice("font.line-height.".length)} value={String(f.value)} stage="plain">
                  <span className="fd-lh" style={{ lineHeight: v(f.name) }}>Running text shows how much air sits between lines.</span>
                </Tile>
              ))}
            </div>
          </Sub>
        </Stack>
      </div>
      <Sub title="Text styles">
        <Scale>
          {styles.map((s) => {
            const x = s.value as Typo
            const key = s.name.slice("text.".length)
            return (
              <Step key={s.name} name={key} value={`${dim(x.fontSize)} · ${x.lineHeight} · ${x.fontWeight}`}>
                <Text style={key as never} truncate="end">{key.startsWith("display") ? "Account settings" : "The quick brown fox jumps over the lazy dog"}</Text>
              </Step>
            )
          })}
        </Scale>
      </Sub>
    </Section>
  )
}

function Color({ t, mode }: { t: ThemeFile; mode: "light" | "dark" }) {
  const roles = t.modes[mode]
  const ratio = (role: string) => t.contrast.find((c) => c.mode === mode && c.role === role)
  const groups = [
    { prefix: "color.bg.", title: "Backgrounds" },
    { prefix: "color.fg.", title: "Text and icons" },
    { prefix: "color.border.", title: "Strokes" },
  ]
  const ramps = [...new Set(t.shared.filter((x) => x.type === "color" && /^color\.[a-z]+\.\d+$/.test(x.name)).map((x) => x.name.split(".")[1]!))]
  return (
    <Section
      id="color"
      title="Colour"
      count={roles.filter((r) => r.name.startsWith("color.")).length}
      intro={`Roles are what components use; each points at a step in a ramp. Shown for ${mode} mode; switch modes at the top. The pill is contrast against the role's usual background.`}
    >
      {groups.map((g) => (
        <Sub key={g.prefix} title={g.title}>
          <div className="fd-swatches">
            {roles.filter((r) => r.name.startsWith(g.prefix)).map((r) => {
              const role = r.name.slice("color.".length)
              const c = ratio(role)
              const ink = g.prefix === "color.fg."
              const pairs = r.name.includes(".on-") ? v(`color.bg.${r.name.split(".on-")[1]}`) : v("color.bg.surface")
              return (
                <div key={r.name} className="fd-swatch" title={`${role} ${hex(r)}`}>
                  <div className="fd-swatch-fill" style={ink ? { background: pairs, color: v(r.name) } : { background: v(r.name) }}>
                    {ink && <span className="fd-swatch-aa">Aa</span>}
                    {c && <span className="fd-ratio">{c.ratio}:1</span>}
                  </div>
                  <div className="fd-swatch-meta">
                    <span className="fd-name">{role.slice(role.indexOf(".") + 1)}</span>
                    <span className="fd-value">{[hex(r), r.aliasOf?.replace("color.", "")].filter(Boolean).join(" · ")}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </Sub>
      ))}
      <Sub title="Ramps">
        <div className="fd-ramps">
          {ramps.map((ramp) => {
            const steps = t.shared.filter((x) => x.name.startsWith(`color.${ramp}.`) && /\d+$/.test(x.name))
            return (
              <div key={ramp} className="fd-ramp">
                <span className="fd-name">{ramp}</span>
                <div className="fd-ramp-strip">
                  {steps.map((s) => (
                    <div key={s.name} className="fd-ramp-step" title={`${s.name} ${hex(s)}`}>
                      <span className="fd-ramp-chip" style={{ background: v(s.name) }} />
                      <span className="fd-value">{s.name.split(".")[2]}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </Sub>
    </Section>
  )
}

function Measures({ t }: { t: ThemeFile }) {
  const by = (prefix: string) => t.shared.filter((x) => x.name.startsWith(prefix))
  return (
    <Section id="space" title="Space and shape" intro="Spacing steps, fixed sizes for controls and icons, stroke widths, corner radius and elevation.">
      <div className="fd-cols">
        <Sub title="Space">
          <Scale>
            {by("space.").map((s) => (
              <Step key={s.name} name={s.name.slice("space.".length)} value={dim(s.value as Dim)}>
                <span className="fd-bar" style={{ width: v(s.name) }} />
              </Step>
            ))}
          </Scale>
        </Sub>
        <Stack gap="lg">
          <Sub title="Controls and icons">
            <div className="fd-sizes">
              {[...by("size.control."), ...by("size.icon.")].map((s) => (
                <div key={s.name} className="fd-size">
                  <span className="fd-size-box" style={{ width: v(s.name), height: v(s.name) }} />
                  <span className="fd-name">{s.name.slice("size.".length)}</span>
                  <span className="fd-value">{dim(s.value as Dim)}</span>
                </div>
              ))}
            </div>
          </Sub>
          <Sub title="Dialog widths">
            <Scale>
              {by("size.dialog.").map((s) => (
                <Step key={s.name} name={s.name.slice("size.dialog.".length)} value={dim(s.value as Dim)}>
                  <span className="fd-bar fd-bar-soft" style={{ width: `calc(${v(s.name)} / 3)` }} />
                </Step>
              ))}
            </Scale>
          </Sub>
        </Stack>
      </div>
      <Sub title="Radius">
        <div className="fd-tiles">
          {by("radius.").map((s) => (
            <Tile key={s.name} name={s.name} value={dim(s.value as Dim)}>
              <span className="fd-shape" style={{ borderRadius: v(s.name) }} />
            </Tile>
          ))}
        </div>
      </Sub>
      <Sub title="Strokes, elevation and overlay">
        <div className="fd-tiles">
          {by("border.width.").map((s) => (
            <Tile key={s.name} name={s.name.slice("border.".length)} value={dim(s.value as Dim)}>
              <span className="fd-shape fd-stroke" style={{ borderWidth: v(s.name) }} />
            </Tile>
          ))}
          {by("shadow.").map((s) => (
            <Tile key={s.name} name={s.name} value={`${(s.value as unknown[]).length} layers`}>
              <span className="fd-shape fd-raised" style={{ boxShadow: v(s.name) }} />
            </Tile>
          ))}
          {by("blur.").map((s) => (
            <Tile key={s.name} name={s.name} value={`${dim(s.value as Dim)} blur + scrim`}>
              <span className="fd-overlay">
                <span className="fd-overlay-page">Page behind</span>
                <span className="fd-overlay-veil" style={{ backdropFilter: `blur(${v(s.name)})`, background: v("color.overlay.scrim") }} />
              </span>
            </Tile>
          ))}
        </div>
      </Sub>
    </Section>
  )
}

function Motion({ t }: { t: ThemeFile }) {
  const by = (prefix: string) => t.shared.filter((x) => x.name.startsWith(prefix))
  return (
    <Section
      id="motion"
      title="Motion"
      intro="Durations, easing curves and how far things move. Hover a row to play it; press the button to feel the press. Components animate only through these tokens, and reduced-motion settings turn movement into a quick fade."
    >
      <div className="fd-cols">
        <Sub title="Durations">
          <Scale>
            {by("duration.").map((s) => (
              <Step key={s.name} name={s.name.slice("duration.".length)} value={dim(s.value as Dim)}>
                <span className="fd-track"><span className="fd-dot" style={{ transitionDuration: v(s.name), transitionTimingFunction: v("easing.standard") }} /></span>
              </Step>
            ))}
          </Scale>
        </Sub>
        <Sub title="Easing">
          <Scale>
            {by("easing.").map((s) => (
              <Step key={s.name} name={s.name.slice("easing.".length)} value={(s.value as number[]).join(", ")}>
                <span className="fd-track"><span className="fd-dot" style={{ transitionDuration: v("duration.slow"), transitionTimingFunction: v(s.name) }} /></span>
              </Step>
            ))}
          </Scale>
        </Sub>
      </div>
      <Sub title="Micro-interactions">
        <Scale>
          {by("motion.").map((s) => (
            <Step key={s.name} name={s.name.slice("motion.".length)} value={typeof s.value === "number" ? String(s.value) : dim(s.value as Dim)}>
              {s.name === "motion.press.scale" && <Button label="Press and hold" size="sm" />}
            </Step>
          ))}
          <Step name="dialog" value="fade, rise and grow; exits faster">
            <DialogTrigger>
              <Button label="Open a dialog" size="sm" />
              <Dialog title="Motion check" description="Watch it arrive, then close it to see it leave." actions={<Button label="Close" variant="primary" />} />
            </DialogTrigger>
          </Step>
        </Scale>
      </Sub>
    </Section>
  )
}

function Icons() {
  return (
    <Section id="icons" title="Icons" count={ICON_NAMES.length} intro="Each name maps to a Phosphor glyph on web and mobile. Components take them through iconStart and iconEnd.">
      <div className="fd-icons">
        {ICON_NAMES.map((name) => (
          <div key={name} className="fd-icon" title={name}>
            <Icon name={name} size="lg" />
            <span className="fd-value">{name}</span>
          </div>
        ))}
      </div>
    </Section>
  )
}

export function Foundations({ t, mode }: { t: ThemeFile; mode: "light" | "dark" }) {
  return (
    <>
      <nav className="lib-jump fd-jump" aria-label="Element groups">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#el-${s.id}`} onClick={(e) => {
            e.preventDefault()
            document.getElementById(`el-${s.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })
          }}>
            <span>{s.title}</span>
          </a>
        ))}
      </nav>
      <Type t={t} />
      <Color t={t} mode={mode} />
      <Measures t={t} />
      <Motion t={t} />
      <Icons />
    </>
  )
}

/** Gallery-only layout rules; the swatches need raw boxes, which no DNA component should offer. */
export const foundationsCss = `
.fd-jump { margin-top: calc(-1 * var(--dna-space-sm)); }
.fd-jump a { padding-right: var(--dna-space-sm); }
.fd-sec { display: flex; flex-direction: column; gap: var(--dna-space-lg); padding-top: var(--dna-space-lg); border-top: var(--dna-border-width-default) solid var(--dna-color-border-default); scroll-margin-top: calc(var(--lib-head, 3.5rem) + var(--dna-space-md)); }
.fd-sub { display: flex; flex-direction: column; gap: var(--dna-space-xs); min-width: 0; }
.fd-sub-title { font-family: var(--dna-font-family-text); font-size: var(--dna-font-size-xs); font-weight: var(--dna-font-weight-semibold); letter-spacing: 0.06em; text-transform: uppercase; color: var(--dna-color-fg-muted); }
.fd-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); gap: var(--dna-space-lg) var(--dna-space-xl); align-items: start; }
.fd-name { font-family: var(--dna-font-family-code); font-size: var(--dna-font-size-sm); color: var(--dna-color-fg-default); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fd-value { font-family: var(--dna-font-family-text); font-size: var(--dna-font-size-xs); color: var(--dna-color-fg-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* Compact scales */
.fd-scale { display: flex; flex-direction: column; border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-md); background: var(--dna-color-bg-surface); overflow: hidden; }
.fd-step-row { display: grid; grid-template-columns: 7.5rem 6.5rem minmax(0, 1fr); gap: var(--dna-space-sm); align-items: center; min-height: var(--dna-size-control-md); padding: var(--dna-space-2xs) var(--dna-space-sm); }
.fd-step-row + .fd-step-row { border-top: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.fd-sample { min-width: 0; display: flex; align-items: center; }

/* Tiles */
.fd-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: var(--dna-space-sm); }
.fd-tiles[data-size="lg"] { grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr)); }
.fd-tiles[data-size="sm"] { grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr)); }
.fd-tile { display: flex; flex-direction: column; min-width: 0; border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-md); background: var(--dna-color-bg-surface); overflow: hidden; }
.fd-tile-stage { display: flex; align-items: center; justify-content: center; min-height: 5.5rem; padding: var(--dna-space-md); }
.fd-tile-stage[data-stage="canvas"] { background-color: var(--dna-color-bg-canvas); background-image: radial-gradient(var(--dna-color-border-pattern) 1px, transparent 1px); background-size: 12px 12px; }
.fd-tile-stage[data-stage="plain"] { justify-content: flex-start; }
.fd-tile-meta { display: flex; flex-direction: column; gap: 1px; padding: var(--dna-space-xs) var(--dna-space-sm); border-top: var(--dna-border-width-default) solid var(--dna-color-border-default); min-width: 0; }
.fd-family { display: flex; flex-direction: column; gap: var(--dna-space-2xs); min-width: 0; color: var(--dna-color-fg-default); }
.fd-family-aa { font-size: var(--dna-font-size-3xl); line-height: 1; }
.fd-family-set { font-size: var(--dna-font-size-sm); color: var(--dna-color-fg-muted); }
.fd-lh { display: block; font-family: var(--dna-font-family-text); font-size: var(--dna-font-size-sm); color: var(--dna-color-fg-default); background: color-mix(in srgb, var(--dna-color-bg-accent) 6%, transparent); }
.fd-shape { display: block; width: var(--dna-size-control-lg); height: var(--dna-size-control-lg); background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-control); }
.fd-stroke { border-color: var(--dna-color-border-control-hover); }
.fd-raised { background: var(--dna-color-bg-raised); border: none; border-radius: var(--dna-radius-md); }
.fd-overlay { position: relative; display: block; width: 100%; height: var(--dna-size-control-lg); overflow: hidden; border-radius: var(--dna-radius-sm); background: var(--dna-color-bg-surface); outline: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.fd-overlay-page { display: block; padding: var(--dna-space-xs); font-family: var(--dna-font-family-text); font-size: var(--dna-font-size-sm); white-space: nowrap; }
.fd-overlay-veil { position: absolute; inset: 0; left: 45%; }

/* Colour */
.fd-swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); gap: var(--dna-space-sm); }
.fd-swatch { display: flex; flex-direction: column; min-width: 0; border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-md); overflow: hidden; background: var(--dna-color-bg-surface); }
.fd-swatch-fill { position: relative; display: flex; align-items: center; justify-content: center; height: 4rem; border-bottom: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.fd-swatch-aa { font-family: var(--dna-font-family-text); font-size: var(--dna-font-size-2xl); font-weight: var(--dna-font-weight-medium); }
.fd-ratio { position: absolute; right: var(--dna-space-2xs); bottom: var(--dna-space-2xs); padding: 0 var(--dna-space-2xs); border-radius: var(--dna-radius-full); background: var(--dna-color-bg-surface); color: var(--dna-color-fg-muted); font-family: var(--dna-font-family-text); font-size: var(--dna-font-size-xs); line-height: 1.5; box-shadow: 0 0 0 var(--dna-border-width-default) var(--dna-color-border-default); }
.fd-swatch-meta { display: flex; flex-direction: column; gap: 1px; padding: var(--dna-space-xs) var(--dna-space-sm); min-width: 0; }
.fd-ramps { display: flex; flex-direction: column; gap: var(--dna-space-sm); }
.fd-ramp { display: grid; grid-template-columns: 6rem minmax(0, 1fr); gap: var(--dna-space-sm); align-items: start; }
.fd-ramp > .fd-name { padding-top: var(--dna-space-xs); }
.fd-ramp-strip { display: flex; border-radius: var(--dna-radius-md); overflow: hidden; border: var(--dna-border-width-default) solid var(--dna-color-border-default); }
.fd-ramp-step { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; background: var(--dna-color-bg-surface); }
.fd-ramp-chip { display: block; height: var(--dna-size-control-md); }
.fd-ramp-step > .fd-value { padding: 2px var(--dna-space-2xs); text-align: center; }

/* Space and size */
.fd-bar { display: block; height: var(--dna-space-xs); min-width: 1px; border-radius: 1px; background: var(--dna-color-fg-subtle); }
.fd-bar-soft { background: var(--dna-color-bg-neutral-hover); }
.fd-sizes { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--dna-space-md); padding: var(--dna-space-md); border: var(--dna-border-width-default) solid var(--dna-color-border-default); border-radius: var(--dna-radius-md); background: var(--dna-color-bg-surface); }
.fd-size { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.fd-size-box { display: block; margin-bottom: var(--dna-space-2xs); border-radius: var(--dna-radius-sm); background: var(--dna-color-bg-neutral); border: var(--dna-border-width-default) solid var(--dna-color-border-control); }

/* Motion */
.fd-track { display: block; position: relative; width: 100%; height: var(--dna-space-xs); border-radius: var(--dna-radius-full); background: var(--dna-color-bg-neutral); }
.fd-dot { position: absolute; top: 50%; left: 0; width: var(--dna-space-md); height: var(--dna-space-md); margin-top: calc(var(--dna-space-md) / -2); border-radius: var(--dna-radius-full); background: var(--dna-color-fg-default); transition-property: left; }
.fd-step-row:hover .fd-dot { left: calc(100% - var(--dna-space-md)); }

/* Icons */
.fd-icons { display: grid; grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr)); gap: var(--dna-space-xs); }
.fd-icon { display: flex; flex-direction: column; align-items: center; gap: var(--dna-space-xs); min-width: 0; padding: var(--dna-space-sm) var(--dna-space-2xs) var(--dna-space-xs); border-radius: var(--dna-radius-md); background: var(--dna-color-bg-surface); border: var(--dna-border-width-default) solid var(--dna-color-border-default); color: var(--dna-color-fg-default); }
.fd-icon > .fd-value { max-width: 100%; }

@media (max-width: 600px) {
  .fd-step-row { grid-template-columns: 6rem minmax(0, 1fr); }
  .fd-step-row > .fd-sample { grid-column: 1 / -1; }
  .fd-ramp { grid-template-columns: minmax(0, 1fr); }
  .fd-ramp-step > .fd-value { display: none; }
}
`
