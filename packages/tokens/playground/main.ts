/**
 * Theme playground: every theme parameter as a control, running the same
 * generator and CSS emitter as the build, so what you see here is exactly
 * what the build would produce for these parameters.
 */
import { flatten, resolveAll, type ResolvedToken } from "../build/dtcg.ts"
import { cssValue, modeDecls, sharedDecls, type Color } from "../build/css.ts"
import { CHROMATIC_STEPS, NEUTRAL_STEPS, generateTheme, type GeneratedTheme } from "../build/theme/generate.ts"
import { PALETTE, type ThemeParamsInput } from "../build/theme/schema.ts"
import zero from "../src/themes/zero.theme.json"

type Params = {
  name: string
  description?: string
  color: Record<string, unknown> & { master: string | null; status: Record<string, string> }
  type: { text: string[]; heading: string[]; code: string[]; baseSize: number; ratio: number; weights: Record<string, number> }
  space: Record<string, number>
  shape: Record<string, number>
  motion: Record<string, number>
  overrides: Record<string, unknown>
}

const ZERO: Params = {
  ...(zero as unknown as Params),
  color: { harmony: 0.6, vividness: 1, status: { danger: "red", warning: "orange", success: "green", info: "blue" }, ...zero.color, master: null },
  type: { weights: { regular: 400, medium: 500, semibold: 600, bold: 700 }, ...zero.type },
  overrides: {},
}

const STORE = "dna-playground-params-v4"
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T

function load(): Params {
  try {
    const saved = localStorage.getItem(STORE)
    if (saved) {
      const p = JSON.parse(saved) as Params
      const base = clone(ZERO)
      return { ...base, ...p, color: { ...base.color, ...p.color }, type: { ...base.type, ...p.type } }
    }
  } catch {
    // Storage blocked or corrupt: start from theme zero.
  }
  return clone(ZERO)
}

function save(p: Params): void {
  try {
    localStorage.setItem(STORE, JSON.stringify(p))
  } catch {
    // Not fatal; the page works without storage.
  }
}

let params = load()

// ---------------------------------------------------------------------------
// Controls

interface Slider {
  group: keyof Params
  key: string
  sub?: string
  label: string
  min: number
  max: number
  step: number
  unit?: string
  hint: string
  hue?: true
}

const SLIDERS: Array<{ title: string; items: Slider[] }> = [
  {
    title: "Colour",
    items: [
      { group: "color", key: "neutralHue", label: "Grey hue", min: 0, max: 360, step: 1, unit: "°", hue: true, hint: "Which hue the greys lean towards. Only visible when grey tint is above 0." },
      { group: "color", key: "neutralChroma", label: "Grey tint", min: 0, max: 0.05, step: 0.001, hint: "0 is pure grey." },
      { group: "color", key: "harmony", label: "Harmony", min: 0, max: 1, step: 0.05, hint: "How strongly the palette adapts to the master colour. 0 is off." },
      { group: "color", key: "vividness", label: "Vividness", min: 0, max: 1.5, step: 0.05, unit: "×", hint: "Saturation of every palette colour." },
      { group: "color", key: "minContrast", label: "Minimum text contrast", min: 3, max: 7, step: 0.1, unit: ":1", hint: "4.5 is WCAG AA, 7 is AAA. Every text role must meet it or the theme fails." },
    ],
  },
  {
    title: "Type",
    items: [
      { group: "type", key: "baseSize", label: "Body size", min: 12, max: 20, step: 1, unit: "px", hint: "" },
      { group: "type", key: "ratio", label: "Scale ratio", min: 1.05, max: 1.6, step: 0.005, hint: "Each heading step is this much bigger than the last." },
      { group: "type", key: "weights", sub: "regular", label: "Regular weight", min: 100, max: 900, step: 100, hint: "" },
      { group: "type", key: "weights", sub: "medium", label: "Medium weight", min: 100, max: 900, step: 100, hint: "" },
      { group: "type", key: "weights", sub: "semibold", label: "Semibold weight", min: 100, max: 900, step: 100, hint: "" },
      { group: "type", key: "weights", sub: "bold", label: "Bold weight", min: 100, max: 900, step: 100, hint: "Weights only show if the font has them." },
    ],
  },
  {
    title: "Space",
    items: [
      { group: "space", key: "base", label: "Spacing unit", min: 2, max: 8, step: 1, unit: "px", hint: "Every gap and padding is a multiple of this." },
      { group: "space", key: "density", label: "Density", min: 0.75, max: 1.5, step: 0.05, unit: "×", hint: "Scales spacing and control heights together." },
    ],
  },
  {
    title: "Shape and depth",
    items: [
      { group: "shape", key: "radius", label: "Corner radius", min: 0, max: 24, step: 1, unit: "px", hint: "The medium radius; small, large and extra large scale from it." },
      { group: "shape", key: "depth", label: "Shadow depth", min: 0, max: 1, step: 0.05, hint: "0 is completely flat." },
    ],
  },
  {
    title: "Motion",
    items: [{ group: "motion", key: "speed", label: "Speed", min: 0, max: 3, step: 0.1, unit: "×", hint: "0 turns motion off. Hover the buttons to feel it." }],
  },
]

/** Theme zero uses IBM Plex Mono everywhere. The others are there to compare against, not proposals. */
type FontOption = { label: string; stack: string[]; google?: string }
const PLEX_MONO: FontOption = { label: "IBM Plex Mono (theme zero)", stack: ZERO.type.code, google: "IBM+Plex+Mono:wght@100;200;300;400;500;600;700" }
const FONTS: FontOption[] = [
  PLEX_MONO,
  { label: "IBM Plex Sans", stack: ["IBM Plex Sans", "system-ui", "sans-serif"], google: "IBM+Plex+Sans:wght@100..700" },
  { label: "IBM Plex Serif", stack: ["IBM Plex Serif", "Georgia", "serif"], google: "IBM+Plex+Serif:wght@100;200;300;400;500;600;700" },
  { label: "System UI", stack: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"] },
  { label: "System mono", stack: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"] },
  { label: "Noto Sans", stack: ["Noto Sans", "system-ui", "sans-serif"], google: "Noto+Sans:wght@100..900" },
  { label: "Inter", stack: ["Inter", "system-ui", "sans-serif"], google: "Inter:wght@100..900" },
]
const CODE_FONTS: FontOption[] = [
  PLEX_MONO,
  { label: "System mono", stack: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"] },
  { label: "JetBrains Mono", stack: ["JetBrains Mono", "ui-monospace", "monospace"], google: "JetBrains+Mono:wght@100..800" },
]

const loadedFonts = new Set<string>()
function loadGoogleFont(family: string | undefined): void {
  if (!family || loadedFonts.has(family)) return
  loadedFonts.add(family)
  const link = document.createElement("link")
  link.rel = "stylesheet"
  link.href = `https://fonts.googleapis.com/css2?family=${family}&display=swap`
  document.head.append(link)
}

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T

function read(s: Slider): number {
  const g = params[s.group] as Record<string, unknown>
  return (s.sub ? (g[s.key] as Record<string, number>)[s.sub] : g[s.key]) as number
}

function write(s: Slider, v: number): void {
  const g = params[s.group] as Record<string, unknown>
  if (s.sub) (g[s.key] as Record<string, number>)[s.sub] = v
  else g[s.key] = v
}

const fmt = (s: Slider, v: number) => {
  const digits = s.step >= 1 ? 0 : String(s.step).split(".")[1]!.length
  return `${v.toFixed(digits)}${s.unit ?? ""}`
}

function buildControls(): void {
  const host = $("#controls")
  host.replaceChildren()
  for (const section of SLIDERS) {
    const fs = document.createElement("fieldset")
    fs.innerHTML = `<legend>${section.title}</legend>`
    for (const s of section.items) {
      const id = `c-${s.key}${s.sub ? `-${s.sub}` : ""}`
      const row = document.createElement("div")
      row.className = "ctl"
      row.innerHTML = `
        <div class="ctl-head"><label for="${id}">${s.label}</label><output for="${id}"></output></div>
        <input type="range" id="${id}" min="${s.min}" max="${s.max}" step="${s.step}" class="${s.hue ? "hue" : ""}">
        ${s.hint ? `<p class="hint">${s.hint}</p>` : ""}`
      const input = $<HTMLInputElement>("input", row)
      const out = $<HTMLOutputElement>("output", row)
      input.value = String(read(s))
      out.textContent = fmt(s, read(s))
      input.addEventListener("input", () => {
        write(s, Number(input.value))
        out.textContent = fmt(s, Number(input.value))
        schedule()
      })
      fs.append(row)
    }
    if (section.title === "Colour") fs.prepend(masterPicker())
    if (section.title === "Colour") fs.append(statusPicker())
    if (section.title === "Type") fs.prepend(fontPicker("text", "Text font", FONTS), fontPicker("heading", "Heading font", FONTS), fontPicker("code", "Code font", CODE_FONTS))
    host.append(fs)
  }
  host.append(overridesEditor())
}

function fontPicker(key: "text" | "heading" | "code", label: string, options: FontOption[]): HTMLElement {
  const row = document.createElement("div")
  row.className = "ctl"
  const id = `c-${key}`
  row.innerHTML = `
    <div class="ctl-head"><label for="${id}">${label}</label></div>
    <select id="${id}">${options.map((o, i) => `<option value="${i}">${o.label}</option>`).join("")}<option value="custom">Custom stack…</option></select>
    <input type="text" class="custom" spellcheck="false" placeholder="Family, fallback, generic" hidden>
    `
  const select = $<HTMLSelectElement>("select", row)
  const custom = $<HTMLInputElement>("input", row)
  const current = params.type[key].join("|")
  const match = options.findIndex((o) => o.stack.join("|") === current)
  if (match >= 0) {
    select.value = String(match)
    loadGoogleFont(options[match]!.google)
  } else {
    select.value = "custom"
    custom.hidden = false
    custom.value = params.type[key].join(", ")
  }
  const applyCustom = () => {
    const stack = custom.value.split(",").map((f) => f.trim().replace(/^["']|["']$/g, "")).filter(Boolean)
    if (stack.length) {
      params.type[key] = stack
      schedule()
    }
  }
  select.addEventListener("change", () => {
    custom.hidden = select.value !== "custom"
    if (select.value === "custom") {
      custom.value = params.type[key].join(", ")
      custom.focus()
      return
    }
    const o = options[Number(select.value)]!
    loadGoogleFont(o.google)
    params.type[key] = [...o.stack]
    schedule()
  })
  custom.addEventListener("change", applyCustom)
  return row
}

function masterPicker(): HTMLElement {
  const row = document.createElement("div")
  row.className = "ctl"
  row.innerHTML = `
    <div class="ctl-head"><label for="c-master">Master colour</label><output for="c-master"></output></div>
    <div class="master-row">
      <input type="color" id="c-master">
      <label class="check"><input type="checkbox" id="c-master-on"> Use a master colour</label>
    </div>
    <p class="hint">Becomes the accent and pulls every palette colour towards it. Off keeps the accent grey.</p>`
  const color = $<HTMLInputElement>("#c-master", row)
  const on = $<HTMLInputElement>("#c-master-on", row)
  const out = $<HTMLOutputElement>("output", row)
  const sync = () => {
    params.color.master = on.checked ? color.value : null
    color.disabled = !on.checked
    out.textContent = params.color.master ?? "none"
  }
  color.value = params.color.master ?? "#9caf88"
  on.checked = params.color.master !== null
  sync()
  color.addEventListener("input", () => (sync(), schedule()))
  on.addEventListener("change", () => (sync(), schedule()))
  return row
}

function statusPicker(): HTMLElement {
  const row = document.createElement("div")
  row.className = "ctl"
  row.innerHTML = `<div class="ctl-head"><span class="ctl-label">Status colours</span></div><div class="status-grid"></div>`
  const grid = $(".status-grid", row)
  for (const key of ["danger", "warning", "success", "info"]) {
    const id = `c-status-${key}`
    const cell = document.createElement("div")
    cell.innerHTML = `<label for="${id}" class="hint">${key}</label><select id="${id}">${PALETTE.map((p) => `<option>${p}</option>`).join("")}</select>`
    const sel = $<HTMLSelectElement>("select", cell)
    sel.value = params.color.status[key]!
    sel.addEventListener("change", () => {
      params.color.status[key] = sel.value
      schedule()
    })
    grid.append(cell)
  }
  return row
}

function overridesEditor(): HTMLElement {
  const fs = document.createElement("fieldset")
  fs.innerHTML = `
    <legend>Overrides</legend>
    <p class="hint">Replace any generated token by path. Colour roles take <code>@light</code> or <code>@dark</code>. Contrast is still checked.</p>
    <textarea id="overrides" rows="5" spellcheck="false" placeholder='{"radius.md": {"value": 2, "unit": "px"}, "color.bg.accent@dark": "{color.accent.400}"}'></textarea>`
  const ta = $<HTMLTextAreaElement>("textarea", fs)
  ta.value = Object.keys(params.overrides).length ? JSON.stringify(params.overrides, null, 2) : ""
  ta.addEventListener("input", () => {
    try {
      params.overrides = ta.value.trim() ? (JSON.parse(ta.value) as Record<string, unknown>) : {}
      ta.removeAttribute("aria-invalid")
      schedule()
    } catch {
      ta.setAttribute("aria-invalid", "true")
      showError("Overrides are not valid JSON yet.")
    }
  })
  return fs
}

// ---------------------------------------------------------------------------
// Rendering

let pending = 0
function schedule(): void {
  cancelAnimationFrame(pending)
  pending = requestAnimationFrame(render)
}

function showError(msg: string | null): void {
  const el = $("#error")
  el.hidden = msg === null
  el.textContent = msg ? `${msg} The preview shows the last theme that passed.` : ""
}

interface Built {
  theme: GeneratedTheme
  shared: ResolvedToken[]
  light: ResolvedToken[]
  dark: ResolvedToken[]
}

function build(p: Params): Built {
  const theme = generateTheme(p as unknown as ThemeParamsInput)
  const flatShared = flatten(theme.shared, "shared")
  const shared = resolveAll(flatShared, flatShared)
  const mode = (m: "light" | "dark") => {
    const flat = flatten(theme.modes[m], m)
    return resolveAll(flat, [...flatShared, ...flat])
  }
  return { theme, shared, light: mode("light"), dark: mode("dark") }
}

function render(): void {
  let built: Built
  try {
    built = build(params)
  } catch (e) {
    showError(e instanceof Error ? e.message : String(e))
    return
  }
  showError(null)
  save(params)

  $("#theme-css").textContent = [
    `.pv {\n${sharedDecls(built.shared, "  ").join("\n")}\n}`,
    `.pv-light {\n${modeDecls(built.light, "  ").join("\n")}\n}`,
    `.pv-dark {\n${modeDecls(built.dark, "  ").join("\n")}\n}`,
  ].join("\n")

  renderPalette(built)
  renderRoles(built)
  renderContrast(built)
  renderSizes(built)
  $<HTMLTextAreaElement>("#json").value = JSON.stringify(exportable(), null, 2)
}

const hexOf = (t: ResolvedToken) => (t.value as Color).hex ?? cssValue(t)

function renderPalette({ shared }: Built): void {
  const host = $("#palette")
  host.replaceChildren()
  const scales: Array<[string, readonly number[]]> = [
    ["neutral", NEUTRAL_STEPS],
    ["brand", CHROMATIC_STEPS],
    ...PALETTE.map((p): [string, readonly number[]] => [p, CHROMATIC_STEPS]),
  ]
  const byName = new Map(shared.map((t) => [t.name, t]))
  for (const [scale, steps] of scales) {
    const row = document.createElement("div")
    row.className = "scale"
    row.innerHTML = `<span class="scale-name">${scale}</span>`
    const strip = document.createElement("div")
    strip.className = "strip"
    strip.style.gridTemplateColumns = `repeat(${steps.length}, minmax(0, 1fr))`
    for (const step of steps) {
      const t = byName.get(`color.${scale}.${step}`)!
      const chip = document.createElement("span")
      chip.className = "chip"
      chip.style.background = hexOf(t)
      chip.title = `color.${scale}.${step}  ${hexOf(t)}`
      chip.innerHTML = `<span>${step}</span>`
      chip.style.color = step >= 500 ? "#fff" : "#000"
      if (t.description) chip.classList.add("exact")
      strip.append(chip)
    }
    row.append(strip)
    host.append(row)
  }
}

function renderRoles({ light, dark }: Built): void {
  const host = $("#roles")
  const darkBy = new Map(dark.map((t) => [t.name, t]))
  host.innerHTML = `<table><thead><tr><th>Role</th><th>Light</th><th>Dark</th></tr></thead><tbody>${light
    .map((t) => {
      const d = darkBy.get(t.name)!
      const cell = (x: ResolvedToken) =>
        `<td><span class="sw" style="background:${cssValue(x)}"></span><code>${x.aliasOf?.replace("color.", "") ?? ""}</code></td>`
      return `<tr><td><code>${t.name.replace("color.", "")}</code></td>${cell(t)}${cell(d)}</tr>`
    })
    .join("")}</tbody></table>`
}

function renderContrast({ theme }: Built): void {
  const rows = theme.contrast
  const moved = rows.filter((c) => c.movedFrom !== undefined).length
  $("#contrast-summary").textContent = `${rows.length} checks passed${moved ? `, ${moved} role${moved > 1 ? "s" : ""} moved off the preferred step to pass` : ""}.`
  $("#contrast").innerHTML = `<table><thead><tr><th>Mode</th><th>Role</th><th>On</th><th class="num">Ratio</th><th class="num">Needs</th><th>Note</th></tr></thead><tbody>${rows
    .map(
      (c) =>
        `<tr><td>${c.mode}</td><td><code>${c.role}</code></td><td><code>${c.against}</code></td><td class="num">${c.ratio.toFixed(2)}</td><td class="num">${c.min}</td><td>${
          c.movedFrom !== undefined ? `moved from ${c.movedFrom}` : ""
        }</td></tr>`,
    )
    .join("")}</tbody></table>`
}

function renderSizes({ shared }: Built): void {
  const values = (prefix: string) =>
    shared.filter((t) => t.name.startsWith(prefix)).map((t) => `${t.name.slice(prefix.length)} ${cssValue(t)}`)
  document.querySelectorAll<HTMLElement>("[data-values]").forEach((el) => {
    el.textContent = values(el.dataset.values!).join("  ·  ")
  })
}

function exportable(): Params {
  const p = clone(params)
  if (!Object.keys(p.overrides).length) delete (p as Partial<Params>).overrides
  return p
}

// ---------------------------------------------------------------------------
// Actions

function wire(): void {
  $("#reset").addEventListener("click", () => {
    params = clone(ZERO)
    buildControls()
    render()
  })
  $("#copy").addEventListener("click", async () => {
    const ta = $<HTMLTextAreaElement>("#json")
    const btn = $("#copy")
    try {
      await navigator.clipboard.writeText(ta.value)
      btn.textContent = "Copied"
    } catch {
      $<HTMLDetailsElement>("#json-wrap").open = true
      ta.focus()
      ta.select()
      btn.textContent = "Selected, press copy"
    }
    setTimeout(() => (btn.textContent = "Copy theme JSON"), 1600)
  })
  $("#name").addEventListener("input", (e) => {
    const v = (e.target as HTMLInputElement).value.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-")
    params.name = /^[a-z]/.test(v) ? v : `t-${v || "theme"}`
    schedule()
  })
  $<HTMLInputElement>("#name").value = params.name

  // Light / dark / both
  document.querySelectorAll<HTMLButtonElement>("[data-show]").forEach((b) =>
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-show]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)))
      $("#previews").dataset.show = b.dataset.show!
    }),
  )

  // Mock dialog
  document.querySelectorAll(".pv").forEach((pv) => {
    const scrim = $(".mock-scrim", pv)
    $(".open-dialog", pv).addEventListener("click", () => (scrim.hidden = false))
    scrim.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => (scrim.hidden = true)))
  })
}

// One preview per mode from the same template
const tpl = $<HTMLTemplateElement>("#preview-tpl")
for (const mode of ["light", "dark"] as const) {
  const node = tpl.content.cloneNode(true) as DocumentFragment
  const pv = $(".pv", node)
  pv.classList.add(`pv-${mode}`)
  $(".pv-mode", pv).textContent = mode === "light" ? "Light" : "Dark"
  $("#previews").append(node)
}

buildControls()
wire()
render()
