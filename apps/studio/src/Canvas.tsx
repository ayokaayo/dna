import { useRef, useState } from "react"
import { Banner, Button, Dialog, Grid, Menu, Select, Stack, Text, TextField } from "@dna/web"
import { ThemeParams, type ThemeParamsInput } from "@dna/tokens/studio"
import { screens, themes } from "./fixtures.ts"
import { JsonView } from "./JsonView.tsx"
import { Preview } from "./Preview.tsx"
import type { Studio } from "./useWorkspace.ts"
import { exportWorkspace } from "./files.ts"

export function Canvas({ studio: s }: { studio: Studio }) {
  const input = useRef<HTMLInputElement>(null)
  const [before, setBefore] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const shown = before && s.session.pending ? s.session.applied : s.workspace
  const themeName = Object.entries(themes).find(([, preset]) => JSON.stringify(ThemeParams.parse(preset)) === JSON.stringify(s.workspace.theme))?.[0] ?? "custom"
  const screenId = Object.entries(screens).find(([, entry]) => JSON.stringify(entry.spec) === JSON.stringify(s.workspace.screen))?.[0] ?? "custom"
  return <Stack gap="lg">
    <Stack gap="xs"><Text style="heading.lg" level={1}>The live canvas</Text><Text color="muted">Start with an example or ask DNA to compose one. Preview each change before applying it to your workspace.</Text></Stack>
    <Stack direction="row" gap="xs" wrap>
      <Button label="Import JSON" iconStart="upload" onPress={() => input.current?.click()} />
      <Menu label="Export applied" iconStart="download" items={[{ id: "workspace", label: "Workspace JSON" }, { id: "screen", label: "Screen JSON" }, { id: "theme", label: "Theme JSON" }, { id: "css", label: "Theme CSS" }]} onAction={id => exportWorkspace(s.session.applied, id as "workspace" | "screen" | "theme" | "css")} />
      <Button label="Undo" iconStart="arrow-left" isDisabled={!s.session.pending && !s.session.history.length} onPress={s.undoChange} />
      <Button label="Reset workspace" variant="tertiary" onPress={() => setResetOpen(true)} />
      <input ref={input} type="file" accept="application/json,.json" hidden aria-label="Import workspace JSON" onChange={event => { const file = event.target.files?.[0]; if (file) void s.importFile(file); event.target.value = "" }} />
    </Stack>
    <Grid columns={2}>
      <Select key={`screen-${s.session.revision}`} label="Screen example" defaultValue={screenId} options={[...Object.entries(screens).map(([value, entry]) => ({ value, label: entry.name })), ...(screenId === "custom" ? [{ value: "custom", label: "Custom screen" }] : [])]} onChange={id => { if (!screens[id]) return; setBefore(false); s.stage({ ...s.workspace, screen: screens[id]!.spec }, screens[id]!.name, "Review this screen example before applying it.") }} />
      <Select key={`theme-${themeName}-${s.session.revision}`} label="Theme preset" defaultValue={themeName} options={[{ value: "zero", label: "Zero · neutral control" }, { value: "punch", label: "Punch · neo brutalist" }, { value: "orbit", label: "Orbit · product workspace" }, ...(themeName === "custom" ? [{ value: "custom", label: `Custom: ${s.workspace.theme.name}` }] : [])]} onChange={id => { if (id in themes) { setBefore(false); s.stage({ ...s.workspace, theme: themes[id as keyof typeof themes] }, `${id} theme`, "Review this theme across the current screen before applying it.") } }} />
    </Grid>
    {s.session.pending && <Banner title={`Preview: ${s.session.pending.title}`.slice(0, 80)} tone="warning" description="This change is not applied yet. You can compare it with your applied workspace, apply it or discard it." actions={<><Button label="Discard preview" size="sm" onPress={() => { setBefore(false); s.discardChange() }} /><Button label="Apply changes" size="sm" variant="primary" onPress={() => { setBefore(false); s.applyChange() }} /></>} />}
    <Stack direction="row" justify="between" gap="sm" wrap>
      <Stack direction="row" gap="xs" wrap>
        <Button label={s.viewMode === "light" ? "Preview dark mode" : "Preview light mode"} iconStart={s.viewMode === "light" ? "moon" : "sun"} size="sm" onPress={() => s.setViewMode(s.viewMode === "light" ? "dark" : "light")} />
        <Button label={s.phone ? "Use full width" : "Use phone width"} size="sm" onPress={() => s.setPhone(!s.phone)} />
        {s.session.pending && <Button label={before ? "Show proposed" : "Compare applied"} size="sm" onPress={() => setBefore(!before)} />}
      </Stack>
      <Text style="label.sm" color="muted">{before && s.session.pending ? "Applied" : s.session.pending ? "Proposed" : "Applied"} · {shown.theme.name} · {s.viewMode}</Text>
    </Stack>
    <Preview workspace={shown} mode={s.viewMode} phone={s.phone} />
    <ThemeEditor key={s.session.revision} theme={s.workspace.theme} onPreview={theme => { setBefore(false); s.stage({ ...s.workspace, theme }, "Custom theme", "Review your theme parameters across the screen, in both modes.") }} />
    <details className="studio-details"><summary>Screen specification</summary><JsonView value={shown.screen} filename="screen.json" /></details>
    <Dialog title="Reset this workspace?" description="This replaces your saved workspace with the original example and clears this conversation. Export first if you want to keep your work." isOpen={resetOpen} onClose={() => setResetOpen(false)} actions={<><Button label="Keep working" onPress={() => setResetOpen(false)} /><Button label="Reset workspace" variant="danger" onPress={() => { s.reset(); setResetOpen(false) }} /></>} />
  </Stack>
}
function ThemeEditor({ theme, onPreview }: { theme: ThemeParamsInput; onPreview: (theme: ThemeParamsInput) => void }) {
  const [name, setName] = useState(theme.name)
  const [master, setMaster] = useState(theme.color.master ?? "")
  const [font, setFont] = useState(theme.type.heading[0]!)
  const [radius, setRadius] = useState(String(theme.shape?.radius ?? 6))
  const [density, setDensity] = useState(String(theme.space?.density ?? 1))
  const [error, setError] = useState("")
  const preview = () => {
    try { onPreview({ ...theme, name, color: { ...theme.color, master: master || null, ...(master ? { accent: "brand" } : {}) }, type: { ...theme.type, heading: [font, "system-ui", "sans-serif"] }, shape: { ...theme.shape, radius: Number(radius) }, space: { ...theme.space, density: Number(density) } }); setError("") }
    catch (e) { setError(e instanceof Error ? e.message : "Check your theme parameters.") }
  }
  return <details className="studio-details"><summary>Adjust theme parameters</summary><Stack gap="md">
    <Text style="body.sm" color="muted">Change the inputs; DNA generates the tokens and checks text contrast in both modes.</Text>
    <Grid columns={2}>
      <TextField label="Theme name" description="Up to 32 lowercase letters, numbers and hyphens; start with a letter." defaultValue={name} onChange={setName} />
      <TextField label="Master colour" defaultValue={master} placeholder="Hex colour" description="A hex colour, or leave blank for a neutral theme." onChange={setMaster} />
      <Select label="Heading font" defaultValue={font} options={[...new Set([font, "Inter", "Space Grotesk", "DM Sans", "Fraunces", "IBM Plex Sans"])].map(value => ({ value, label: value }))} onChange={setFont} />
      <TextField label="Corner radius" defaultValue={radius} description="Theme parameter from 0 to 24." onChange={setRadius} />
      <TextField label="Density" defaultValue={density} description="Theme parameter from 0.75 to 1.5." onChange={setDensity} />
    </Grid>
    {error && <Banner title="Theme needs a correction" description={error.slice(0, 240)} tone="danger" />}
    <Stack direction="row"><Button label="Preview theme changes" variant="primary" onPress={preview} /></Stack>
  </Stack></details>
}
