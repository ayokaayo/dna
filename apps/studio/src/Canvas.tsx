import { useEffect, useState } from "react"
import { UNSAFE_PortalProvider } from "react-aria"
import { Badge, Button, Select, Stack, Text } from "@dna/web"
import { ThemeParams } from "@dna/tokens/studio"
import { screens, themes } from "./fixtures.ts"
import { Preview } from "./Preview.tsx"
import type { Studio } from "./useWorkspace.ts"
import { useFullscreen } from "./useFullscreen.ts"

export function Canvas({ studio: s }: { studio: Studio }) {
  const [before, setBefore] = useState(false)
  const [fit, setFit] = useState(true)
  const fullscreen = useFullscreen(s.setNotice)
  useEffect(() => { setBefore(false) }, [s.session.revision])
  const shown = before && s.session.pending ? s.session.applied : s.workspace
  const themeName = Object.entries(themes).find(([, preset]) => JSON.stringify(ThemeParams.parse(preset)) === JSON.stringify(s.workspace.theme))?.[0] ?? "custom"
  const screenId = Object.entries(screens).find(([, entry]) => JSON.stringify(entry.spec) === JSON.stringify(s.workspace.screen))?.[0] ?? "custom"
  // Fullscreen paints only this subtree; body-level portals would be hidden behind it.
  return <UNSAFE_PortalProvider getContainer={fullscreen.full ? () => fullscreen.ref.current : null}>
    <div className="studio-canvas" ref={fullscreen.ref}>
    <div className="sr-only"><Text style="heading.lg" level={1}>Live canvas</Text></div>
    <div className="studio-toolbar" role="region" aria-label="Canvas controls">
      <Stack direction="row" gap="xs" align="center" wrap>
        <Select key={`screen-${screenId}-${s.session.revision}`} label="Screen example" hideLabel size="sm" defaultValue={screenId} options={[...Object.entries(screens).map(([value, entry]) => ({ value, label: entry.name })), ...(screenId === "custom" ? [{ value: "custom", label: "Custom screen" }] : [])]} onChange={id => { if (screens[id]) s.stage({ ...s.workspace, screen: screens[id]!.spec }, screens[id]!.name, "Review this screen example before applying it.") }} />
        <Select key={`theme-${themeName}-${s.session.revision}`} label="Theme preset" hideLabel size="sm" defaultValue={themeName} options={[{ value: "zero", label: "Zero" }, { value: "punch", label: "Punch" }, { value: "orbit", label: "Orbit" }, ...(themeName === "custom" ? [{ value: "custom", label: `Custom: ${s.workspace.theme.name}` }] : [])]} onChange={id => { if (id in themes) s.stage({ ...s.workspace, theme: themes[id as keyof typeof themes] }, `${id} theme`, "Review this theme before applying it.") }} />
      </Stack>
      <div className="studio-toolbar-actions">
        <div className="studio-toolbar-group" role="group" aria-label="History">
          <Button label="Undo" iconStart="arrow-left" hideLabel size="sm" variant="secondary" isDisabled={!s.session.pending && !s.session.history.length} onPress={s.undoChange} />
        </div>
        <div className="studio-toolbar-group" role="group" aria-label="Preview display">
          <Button label={s.phone ? "Use full width" : "Use phone width"} iconStart={s.phone ? "monitor" : "mobile"} hideLabel variant="secondary" size="sm" onPress={() => s.setPhone(!s.phone)} />
          <Button label={s.viewMode === "light" ? "Preview dark mode" : "Preview light mode"} iconStart={s.viewMode === "light" ? "moon" : "sun"} hideLabel variant="secondary" size="sm" onPress={() => s.setViewMode(s.viewMode === "light" ? "dark" : "light")} />
          <Button label={fit ? "Actual size" : "Fit screen"} size="sm" variant="secondary" onPress={() => setFit(!fit)} />
        </div>
        <div className="studio-toolbar-group" role="group" aria-label="Canvas view">
          <Button label={fullscreen.full ? "Exit fullscreen" : "Fullscreen"} iconStart={fullscreen.full ? "x" : "external-link"} size="sm" variant="secondary" onPress={() => void fullscreen.toggle()} />
        </div>
      </div>
    </div>
    {s.session.pending && <div className="studio-preview-status" role="status">
      <Stack direction="row" gap="xs" align="center"><Badge label={before ? "Applied" : "Preview"} tone="neutral" /><Text style="body.sm">{s.session.pending.title}</Text></Stack>
      <Stack direction="row" gap="xs" wrap>
        <Button label={before ? "Show proposed" : "Compare applied"} size="sm" variant="tertiary" onPress={() => setBefore(!before)} />
        <Button label="Discard preview" size="sm" onPress={s.discardChange} />
        <Button label="Apply changes" isDisabled={Boolean(s.draftIssue)} size="sm" variant="primary" onPress={s.applyChange} />
      </Stack>
    </div>}
    <Preview workspace={shown} mode={s.viewMode} phone={s.phone} fit={fit} fill />
    <div className="studio-canvas-caption"><Text style="label.sm" color="muted">{before && s.session.pending ? "Applied" : s.session.pending ? "Proposed" : "Applied"} · {shown.theme.name} · {s.viewMode}</Text><Text style="label.sm" color="muted">{fit ? "Fitted to canvas" : "Actual size · scroll to explore"}</Text></div>
    </div>
  </UNSAFE_PortalProvider>
}
