import { useEffect, useState } from "react"
import { AppShell, Banner, Button, Dialog, Stack, Text, TextField, TopNav } from "@dna/web"
import { useWorkspace } from "./useWorkspace.ts"
import { Assistant } from "./Assistant.tsx"
import { Home, Library, Checks } from "./Pages.tsx"
import { Canvas } from "./Canvas.tsx"

export function App() {
  const studio = useWorkspace()
  const [connectionOpen, setConnectionOpen] = useState(false)
  const [dark, setDark] = useState(false)
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light" }, [dark])
  const section = studio.route.split("/")[0] ?? "home"
  useEffect(() => { document.title = `DNA · ${section[0]!.toUpperCase()}${section.slice(1)}` }, [section])
  return <>
    <AppShell layout="across" contentLabel="DNA workspace" assistantOpen
      header={<TopNav brand={{ name: "DNA", href: "#/home" }} current={section}
        items={["home", "library", "canvas", "checks"].map(id => ({ id, label: id[0]!.toUpperCase() + id.slice(1), href: `#/${id}` }))}
        onNavigate={studio.go} actions={<>
          <Button label="Connection" iconStart={studio.connection.available ? "link" : "help"} variant="tertiary" size="sm" onPress={() => setConnectionOpen(true)} />
          <Button label={dark ? "Use light interface" : "Use dark interface"} iconStart={dark ? "sun" : "moon"} hideLabel variant="tertiary" onPress={() => setDark(!dark)} />
        </>} />}
      assistant={<Assistant studio={studio} onConnection={() => setConnectionOpen(true)} />}>
      <div className="studio-page">
        {studio.notice && <Banner title="Workspace notice" description={studio.notice.slice(0, 240)} isDismissable onDismiss={() => studio.setNotice("")} />}
        {section === "library" ? <Library studio={studio} /> : section === "canvas" ? <Canvas studio={studio} /> : section === "checks" ? <Checks studio={studio} /> : <Home studio={studio} />}
      </div>
    </AppShell>
    <Dialog title="Assistant connection" isOpen={connectionOpen} onClose={() => setConnectionOpen(false)} actions={<Button label="Done" variant="primary" onPress={() => setConnectionOpen(false)} />}>
      <Stack gap="sm">
        <Text>{studio.connection.message}</Text>
        <Text style="body.sm" color="muted">Changes stay in your browser workspace. The assistant receives your current screen, theme, selected component and recent conversation when you send a message.</Text>
        {studio.connection.requiresAccessCode && <TextField label="Workspace access code" type="password" defaultValue={studio.accessCode} onChange={studio.setAccessCode} description="Kept in memory for this tab only. Never enter your provider API key here." />}
        <Text style="body.sm" color="muted">The library, canvas, imports, exports and checks work without an assistant connection.</Text>
      </Stack>
    </Dialog>
  </>
}
