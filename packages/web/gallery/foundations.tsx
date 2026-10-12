/**
 * Foundations: every atom-level token, read from the resolved theme file so
 * the page cannot drift from what components use. Swatches and samples are
 * drawn with the token's CSS variable; the numbers beside them come from the
 * same resolved values.
 */
import resolved from "@dna/tokens/resolved.json"
import type { CSSProperties, ReactNode } from "react"
import { ICON_NAMES } from "@dna/contracts"
import { Button, Dialog, DialogTrigger, Icon, Stack, Surface, Text } from "../src/index.ts"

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

function Section({ id, title, intro, children }: { id: string; title: string; intro: string; children: ReactNode }) {
  return (
    <Surface border padding="lg" radius="md">
      <Stack gap="lg">
        <Stack gap="2xs">
          <span id={id} />
          <Text style="heading.md" level={2}>{title}</Text>
          <Text style="body.sm" color="muted">{intro}</Text>
        </Stack>
        {children}
      </Stack>
    </Surface>
  )
}

function Sub({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack gap="sm">
      <Text style="label.md" color="muted">{title}</Text>
      {children}
    </Stack>
  )
}

/** A token name and its value, in the same two columns everywhere. */
function Row({ name, value, children }: { name: string; value: string; children?: ReactNode }) {
  return (
    <div className="fd-row">
      <div className="fd-meta">
        <Text style="code.md">{name}</Text>
        <Text style="body.sm" color="muted">{value}</Text>
      </div>
      <div className="fd-sample">{children}</div>
    </div>
  )
}

function Type({ t }: { t: ThemeFile }) {
  const by = (prefix: string) => t.shared.filter((x) => x.name.startsWith(prefix))
  const styles = by("text.")
  return (
    <Section
      id="type"
      title="Type"
      intro="Primitives first (families, sizes, weights, line heights), then the named text styles built from them. Components only ever use the named styles."
    >
      <Sub title="Families">
        {by("font.family.").map((f) => (
          <Row key={f.name} name={f.name} value={(f.value as string[])[0]!}>
            <span style={{ fontFamily: v(f.name), fontSize: v("font.size.lg") }}>Sphinx of black quartz, judge my vow 0123456789</span>
          </Row>
        ))}
      </Sub>
      <Sub title="Sizes">
        {by("font.size.").map((f) => (
          <Row key={f.name} name={f.name} value={dim(f.value as Dim)}>
            <span style={{ fontFamily: v("font.family.text"), fontSize: v(f.name), lineHeight: 1.2 }}>Aa Settings</span>
          </Row>
        ))}
      </Sub>
      <Sub title="Weights">
        {by("font.weight.").map((f) => (
          <Row key={f.name} name={f.name} value={String(f.value)}>
            <span style={{ fontFamily: v("font.family.text"), fontSize: v("font.size.lg"), fontWeight: v(f.name) }}>
              Save changes
            </span>
          </Row>
        ))}
      </Sub>
      <Sub title="Line heights">
        {by("font.line-height.").map((f) => (
          <Row key={f.name} name={f.name} value={String(f.value)}>
            <span className="fd-lh" style={{ fontFamily: v("font.family.text"), fontSize: v("font.size.sm"), lineHeight: v(f.name) }}>
              Two lines of running text show how much air sits between them at this line height.
            </span>
          </Row>
        ))}
      </Sub>
      <Sub title="Text styles">
        {styles.map((s) => {
          const x = s.value as Typo
          const key = s.name.slice("text.".length)
          return (
            <Row key={s.name} name={key} value={`${dim(x.fontSize)} / ${x.lineHeight} / ${x.fontWeight}`}>
              <Text style={key as never}>{key.startsWith("display") ? "Account" : "The quick brown fox jumps over the lazy dog"}</Text>
            </Row>
          )
        })}
      </Sub>
    </Section>
  )
}

function Swatch({ fill, border }: { fill: string; border?: boolean }) {
  return <span className="fd-swatch" style={{ background: fill, ...(border && { outline: `1px solid ${v("color.border.default")}` }) }} />
}

function Color({ t, mode }: { t: ThemeFile; mode: "light" | "dark" }) {
  const roles = t.modes[mode]
  const ratio = (role: string) => t.contrast.find((c) => c.mode === mode && c.role === role)
  const groups = ["color.bg.", "color.fg.", "color.border."]
  const ramps = [...new Set(t.shared.filter((x) => x.type === "color" && /^color\.[a-z]+\.\d+$/.test(x.name)).map((x) => x.name.split(".")[1]!))]
  return (
    <Section
      id="color"
      title="Colour"
      intro={`Roles are what components use; each points at a step in a ramp. Shown for ${mode} mode; switch modes at the top. Contrast is measured against the role's usual background.`}
    >
      {groups.map((g) => (
        <Sub key={g} title={`Roles: ${g.slice(6, -1)}`}>
          {roles.filter((r) => r.name.startsWith(g)).map((r) => {
            const c = ratio(r.name.slice("color.".length))
            const facts = [hex(r), r.aliasOf?.replace("color.", ""), c && `${c.ratio}:1 on ${c.against} (min ${c.min})`]
            return (
              <Row key={r.name} name={r.name.slice("color.".length)} value={facts.filter(Boolean).join(" · ")}>
                {g === "color.fg." ? (
                  <span
                    className="fd-ink"
                    style={{
                      color: v(r.name),
                      // on-* roles are only legible on the background they pair with.
                      ...(r.name.includes(".on-") && { background: v(`color.bg.${r.name.split(".on-")[1]}`) }),
                    }}
                  >
                    Aa Label text
                  </span>
                ) : (
                  <Swatch fill={v(r.name)} border />
                )}
              </Row>
            )
          })}
        </Sub>
      ))}
      <Sub title="Ramps">
        {ramps.map((ramp) => {
          const steps = t.shared.filter((x) => x.name.startsWith(`color.${ramp}.`) && /\d+$/.test(x.name))
          return (
            <div key={ramp} className="fd-ramp">
              <Text style="code.md">{ramp}</Text>
              <div className="fd-steps">
                {steps.map((s) => (
                  <div key={s.name} className="fd-step" title={`${s.name} ${hex(s)}`}>
                    <span className="fd-chip" style={{ background: v(s.name) }} />
                    <Text style="label.sm" color="muted">{s.name.split(".")[2]}</Text>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </Sub>
    </Section>
  )
}

function Measures({ t }: { t: ThemeFile }) {
  const by = (prefix: string) => t.shared.filter((x) => x.name.startsWith(prefix))
  return (
    <Section id="space" title="Space, size and shape" intro="Spacing steps, fixed sizes for controls and icons, stroke widths, corner radius and elevation.">
      <Sub title="Space">
        {by("space.").map((s) => (
          <Row key={s.name} name={s.name} value={dim(s.value as Dim)}>
            <span className="fd-bar" style={{ width: v(s.name) }} />
          </Row>
        ))}
      </Sub>
      <Sub title="Sizes">
        {[...by("size.control."), ...by("size.icon.")].map((s) => (
          <Row key={s.name} name={s.name} value={dim(s.value as Dim)}>
            <span className="fd-box" style={{ width: v(s.name), height: v(s.name) }} />
          </Row>
        ))}
        {by("size.dialog.").map((s) => (
          <Row key={s.name} name={s.name} value={`max width ${dim(s.value as Dim)}`} />
        ))}
      </Sub>
      <Sub title="Strokes">
        {by("border.width.").map((s) => (
          <Row key={s.name} name={s.name} value={dim(s.value as Dim)}>
            <span className="fd-box fd-box-lg fd-stroke" style={{ borderWidth: v(s.name) }} />
          </Row>
        ))}
      </Sub>
      <Sub title="Radius">
        {by("radius.").map((s) => (
          <Row key={s.name} name={s.name} value={dim(s.value as Dim)}>
            <span className="fd-box fd-box-lg" style={{ borderRadius: v(s.name) }} />
          </Row>
        ))}
      </Sub>
      <Sub title="Overlay preset">
        {by("blur.").map((s) => (
          <Row key={s.name} name={s.name} value={`${dim(s.value as Dim)} blur, dimmed by color.overlay.scrim`}>
            <span className="fd-overlay">
              <span className="fd-overlay-page">Page content behind a dialog</span>
              <span className="fd-overlay-veil" style={{ backdropFilter: `blur(${v(s.name)})`, background: v("color.overlay.scrim") }} />
            </span>
          </Row>
        ))}
      </Sub>
      <Sub title="Elevation">
        {by("shadow.").map((s) => (
          <Row key={s.name} name={s.name} value={`${(s.value as unknown[]).length} layers`}>
            <span className="fd-box fd-box-lg fd-raised" style={{ boxShadow: v(s.name) }} />
          </Row>
        ))}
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
      <Sub title="Durations">
        {by("duration.").map((s) => (
          <Row key={s.name} name={s.name} value={dim(s.value as Dim)}>
            <span className="fd-track"><span className="fd-dot" style={{ transitionDuration: v(s.name), transitionTimingFunction: v("easing.standard") }} /></span>
          </Row>
        ))}
      </Sub>
      <Sub title="Micro-interactions">
        {by("motion.").map((s) => (
          <Row
            key={s.name}
            name={s.name}
            value={typeof s.value === "number" ? String(s.value) : dim(s.value as Dim)}
          >
            {s.name === "motion.press.scale" && <Button label="Press and hold" />}
          </Row>
        ))}
        <Row name="Dialog" value="enter: fade, rise and grow; exit: faster, reversed">
          <DialogTrigger>
            <Button label="Open a dialog" />
            <Dialog title="Motion check" description="Watch it arrive, then close it to see it leave." actions={<Button label="Close" variant="primary" />} />
          </DialogTrigger>
        </Row>
      </Sub>
      <Sub title="Easing">
        {by("easing.").map((s) => (
          <Row key={s.name} name={s.name} value={`cubic-bezier(${(s.value as number[]).join(", ")})`}>
            <span className="fd-track"><span className="fd-dot" style={{ transitionDuration: v("duration.slow"), transitionTimingFunction: v(s.name) }} /></span>
          </Row>
        ))}
      </Sub>
    </Section>
  )
}

function Icons() {
  return (
    <Section id="icons" title="Icons" intro={`${ICON_NAMES.length} names, each mapped to a Phosphor glyph on web and mobile. Components take them through iconStart and iconEnd.`}>
      <div className="fd-icons">
        {ICON_NAMES.map((name) => (
          <div key={name} className="fd-icon">
            <Icon name={name} size="md" />
            <Text style="label.sm" color="muted">{name}</Text>
          </div>
        ))}
      </div>
    </Section>
  )
}

export function Foundations({ t, mode }: { t: ThemeFile; mode: "light" | "dark" }) {
  return (
    <Stack gap="xl">
      <Type t={t} />
      <Color t={t} mode={mode} />
      <Measures t={t} />
      <Motion t={t} />
      <Icons />
    </Stack>
  )
}

/** Gallery-only layout rules; the swatches need raw boxes, which no DNA component should offer. */
export const foundationsCss = `
.fd-row { display: grid; grid-template-columns: minmax(0, 15rem) minmax(0, 1fr); gap: var(--dna-space-md); align-items: center; padding-block: var(--dna-space-2xs); border-top: 1px solid var(--dna-color-border-default); }
.fd-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.fd-sample { min-width: 0; overflow-wrap: anywhere; }
.fd-overlay { position: relative; display: block; max-width: 16rem; height: var(--dna-size-control-lg); overflow: hidden; outline: 1px solid var(--dna-color-border-default); }
.fd-overlay-page { display: block; padding: var(--dna-space-xs); font-family: var(--dna-font-family-text); font-size: var(--dna-font-size-md); }
.fd-overlay-veil { position: absolute; inset: 0; left: 50%; }
.fd-ink { display: inline-block; padding: 2px var(--dna-space-xs); font-family: var(--dna-font-family-text); font-size: var(--dna-font-size-md); }
.fd-lh { display: block; max-width: 22rem; }
.fd-swatch { display: block; width: 100%; max-width: 12rem; height: var(--dna-size-control-md); }
.fd-ramp { display: grid; grid-template-columns: 6rem minmax(0, 1fr); gap: var(--dna-space-md); align-items: start; }
.fd-steps { display: grid; grid-template-columns: repeat(auto-fill, minmax(2.75rem, 1fr)); gap: var(--dna-space-2xs); }
.fd-step { display: flex; flex-direction: column; gap: 2px; }
.fd-chip { display: block; height: var(--dna-size-control-sm); }
.fd-bar { display: block; height: var(--dna-space-sm); min-width: 1px; background: var(--dna-color-bg-accent); }
.fd-box { display: block; background: var(--dna-color-bg-neutral); outline: 1px solid var(--dna-color-border-strong); }
.fd-stroke { background: var(--dna-color-bg-surface); outline: none; border-style: solid; border-color: var(--dna-color-border-control); }
.fd-box-lg { width: var(--dna-size-control-lg); height: var(--dna-size-control-lg); }
.fd-raised { background: var(--dna-color-bg-raised); outline: none; }
.fd-track { display: block; position: relative; height: var(--dna-size-icon-sm); max-width: 16rem; background: var(--dna-color-bg-sunken); }
.fd-dot { position: absolute; top: 0; left: 0; width: var(--dna-size-icon-sm); height: 100%; background: var(--dna-color-fg-default); transition-property: left; }
.fd-row:hover .fd-dot { left: calc(100% - var(--dna-size-icon-sm)); }
.fd-icons { display: grid; grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr)); gap: var(--dna-space-sm); }
.fd-icon { display: flex; align-items: center; gap: var(--dna-space-xs); min-width: 0; }
@media (max-width: 600px) { .fd-row, .fd-ramp { grid-template-columns: minmax(0, 1fr); } }
`
