import { useEffect, useRef, useState } from "react"
import { Banner, Button, Dialog, Menu, Select, Stack, Text, TextField } from "@dna/web"
import type { Studio } from "./useWorkspace.ts"
import { checkWorkspace } from "./workspace.ts"
import { exportWorkspace } from "./files.ts"
import { JsonView } from "./JsonView.tsx"

type Draft = { name: string; master: string; font: string; radius: string; density: string }
const draftOf = (s: Studio): Draft => ({ name: s.workspace.theme.name, master: s.workspace.theme.color.master ?? "", font: s.workspace.theme.type.heading[0]!, radius: String(s.workspace.theme.shape?.radius ?? 6), density: String(s.workspace.theme.space?.density ?? 1) })
export function Parameters({ studio: s }: { studio: Studio }) {
  const input = useRef<HTMLInputElement>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [draft, setDraft] = useState(() => draftOf(s))
  const [epoch, setEpoch] = useState(0)
  const error = s.draftIssue
  const setError = s.setDraftIssue
  useEffect(() => () => s.setDraftIssue(""), [])
  const ownTheme = useRef(JSON.stringify(s.workspace.theme))
  const ownRevision = useRef(s.session.revision)
  const serialized = JSON.stringify(s.workspace.theme)
  useEffect(() => {
    if (serialized === ownTheme.current && s.session.revision === ownRevision.current) return
    ownRevision.current = s.session.revision
    ownTheme.current = serialized
    setDraft(draftOf(s)); setEpoch(n => n + 1); setError("")
  }, [serialized, s.session.revision])
  const edit = (key: keyof Draft, value: string) => {
    const next = { ...draft, [key]: value }; setDraft(next)
    if (!/^\d+(\.\d+)?$/.test(next.radius) || !Number.isFinite(Number(next.radius)) || Number(next.radius) < 0 || Number(next.radius) > 24) { setError("Enter a radius from 0 to 24."); return }
    if (!/^\d+(\.\d+)?$/.test(next.density) || !Number.isFinite(Number(next.density)) || Number(next.density) < 0.75 || Number(next.density) > 1.5) { setError("Enter a density from 0.75 to 1.5."); return }
    if (next.master && !/^#[\da-f]{6}$/i.test(next.master)) { setError("Enter a complete six-digit hex colour, or leave it blank."); return }
    const theme = s.workspace.theme
    const checked = checkWorkspace({ ...s.workspace, theme: { ...theme, name: next.name, color: { ...theme.color, master: next.master || null, ...(next.master ? { accent: "brand" } : {}) }, type: { ...theme.type, heading: next.font === theme.type.heading[0] ? theme.type.heading : [next.font, "system-ui", "sans-serif"] }, shape: { ...theme.shape, radius: Number(next.radius) }, space: { ...theme.space, density: Number(next.density) } } })
    if (!checked.ok) { setError(checked.issues.join(" ").slice(0, 240)); return }
    setError("")
    ownTheme.current = JSON.stringify(checked.value.theme)
    if (ownTheme.current !== serialized) {
      const prefix = "Theme parameters updated. "
      const explanation = s.session.pending?.explanation ?? "Review the preview before applying."
      ownRevision.current = s.session.revision + 1
      s.draft(checked.value, s.session.pending?.title ?? "Custom theme", explanation.startsWith(prefix) ? explanation : prefix + explanation)
    }
  }
  return <Stack gap="lg" padding="md">
    <Stack gap="xs"><Text style="heading.sm" level={2}>Shape the theme</Text><Text style="body.sm" color="muted">Valid changes preview immediately. Apply when it feels right.</Text></Stack>
    <Stack key={epoch} gap="md">
      <TextField label="Theme name" description="Lowercase letters, numbers and hyphens; up to 32 characters." defaultValue={draft.name} onChange={v => edit("name", v)} />
      <TextField label="Master colour" description="Six-digit hex, or blank for a neutral theme." placeholder="Hex colour" defaultValue={draft.master} onChange={v => edit("master", v)} />
      <Select label="Heading font" defaultValue={draft.font} options={[...new Set([draft.font, "Inter", "Space Grotesk", "DM Sans", "Fraunces", "IBM Plex Sans"])].map(value => ({ value, label: value }))} onChange={v => edit("font", v)} />
      <TextField label="Corner radius" description="0–24 · from square to rounded." defaultValue={draft.radius} onChange={v => edit("radius", v)} />
      <TextField label="Density" description="0.75–1.5 · from compact to spacious." defaultValue={draft.density} onChange={v => edit("density", v)} />
    </Stack>
    {error && <Banner tone="danger" title="Finish this adjustment" description={error} actions={<Button label="Reset fields" size="sm" onPress={() => { setDraft(draftOf(s)); setEpoch(n => n + 1); setError("") }} />} />}
    {s.session.pending && s.route !== "canvas" && <Button label="Review changes in canvas" iconEnd="arrow-right" onPress={() => s.go("canvas")} />}
    <details className="studio-details"><summary>Workspace files</summary><Stack gap="sm">
      <Button label="Import JSON" iconStart="upload" onPress={() => input.current?.click()} />
      <Menu label="Export applied" iconStart="download" items={[{ id: "workspace", label: "Workspace JSON" }, { id: "screen", label: "Screen JSON" }, { id: "theme", label: "Theme JSON" }, { id: "css", label: "Theme CSS" }]} onAction={id => exportWorkspace(s.session.applied, id as "workspace" | "screen" | "theme" | "css")} />
      <Text style="body.sm" color="muted">Exports contain your applied workspace.</Text>
      <Button label="Reset workspace" variant="tertiary" onPress={() => setResetOpen(true)} />
    </Stack></details>
    <input ref={input} type="file" accept="application/json,.json" hidden aria-label="Import workspace JSON" onChange={event => { const file = event.target.files?.[0]; if (file) void s.importFile(file); event.target.value = "" }} />
    <details className="studio-details"><summary>Screen specification</summary><JsonView value={s.workspace.screen} filename="screen.json" /></details>
    <Dialog title="Reset this workspace?" description="This replaces your saved workspace with the original example and clears this conversation. Export first if you want to keep your work." isOpen={resetOpen} onClose={() => setResetOpen(false)} actions={<><Button label="Keep working" onPress={() => setResetOpen(false)} /><Button label="Reset workspace" variant="danger" onPress={() => { s.reset(); setResetOpen(false) }} /></>} />
  </Stack>
}
