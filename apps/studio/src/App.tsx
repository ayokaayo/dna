import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { AppShell, Banner, Button, Dialog, Stack, Text, TextField, TopNav } from "@dna/web"
import { useWorkspace } from "./useWorkspace.ts"
import { Assistant } from "./Assistant.tsx"
import { Home, Library, Checks } from "./Pages.tsx"
import { Navigation } from "./Navigation.tsx"
import { Canvas } from "./Canvas.tsx"

export function App() {
  const studio = useWorkspace()
  const page = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    page.current?.parentElement?.scrollTo({ top: 0, behavior: "instant" })
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const css = getComputedStyle(document.documentElement)
    const animation = page.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: parseFloat(css.getPropertyValue("--dna-duration-normal")), easing: css.getPropertyValue("--dna-easing-standard").trim(),
    })
    return () => animation?.cancel()
  }, [studio.route])
  const [connectionOpen, setConnectionOpen] = useState(false)
  const [dark, setDark] = useState(false)
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light" }, [dark])
  const section = studio.route.split("/")[0] || "home"
  useEffect(() => { document.title = `DNA · ${section[0]!.toUpperCase()}${section.slice(1)}` }, [section])
  return <>
    <div className="studio-shell"><div className="studio-app">
    <AppShell assistantOpen layout="across" contentLabel="DNA workspace" inset="none"
      sidebar={<Navigation studio={studio} />}
      header={<TopNav brand={{ name: "DNA", href: "#/home", icon: "dna" }} title={section === "home" ? "Design-Native Agent" : section[0]!.toUpperCase() + section.slice(1)}
        onNavigate={studio.go} actions={<>
          <Button label="Connection" iconStart={studio.connection.available ? "link" : "help"} variant="tertiary" size="sm" onPress={() => setConnectionOpen(true)} />
          <Button label={dark ? "Use light interface" : "Use dark interface"} iconStart={dark ? "sun" : "moon"} hideLabel variant="tertiary" onPress={() => setDark(!dark)} />
        </>} />}
      assistant={<Assistant studio={studio} onConnection={() => setConnectionOpen(true)} />}>
      <div ref={page} className="studio-page" data-section={section}>
        {studio.notice && <Banner title="Workspace notice" description={studio.notice.slice(0, 240)} isDismissable onDismiss={() => studio.setNotice("")} />}
        {section === "library" ? <Library studio={studio} mode={dark ? "dark" : "light"} /> : section === "canvas" ? <Canvas studio={studio} /> : section === "checks" ? <Checks studio={studio} /> : <Home studio={studio} />}
      </div>
    </AppShell>
    </div><footer className="studio-footer">
      <Text style="label.sm" color="muted">© {new Date().getFullYear()} Miguel Ângelo · <a href="https://miguelangelo.tech">miguelangelo.tech</a></Text>
      <Text style="label.sm" color="muted">Your experiments stay in this browser.</Text>
    </footer></div>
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
