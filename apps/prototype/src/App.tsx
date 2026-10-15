/** The frame: kaayo's sidebar and top bar around four screens, with the release assistant docked beside them. */
import { AppShell, Avatar, Button, Sidebar, Stack, StatusDot, Text, TopNav } from "@dna/web"
import { useEffect, useState } from "react"
import { Assistant } from "./Assistant.tsx"
import { ME } from "./fixtures.ts"
import { href, type Route } from "./router.ts"
import { Agents } from "./screens/Agents.tsx"
import { ReleaseDetail } from "./screens/ReleaseDetail.tsx"
import { Settings } from "./screens/Settings.tsx"
import { Releases } from "./screens/Releases.tsx"
import { useSettings } from "./settings-store.tsx"
import { useStore } from "./store.tsx"

const TITLES: Record<Route["name"], string> = { releases: "Releases", release: "Releases", agents: "Agents", settings: "Settings" }

export function App({ route, navigate }: { route: Route; navigate: (route: Route) => void }) {
  const { state } = useStore()
  const { state: workspace } = useSettings()
  useEffect(() => { document.title = `${TITLES[route.name]} · ${workspace.saved.name}` }, [route.name, workspace.saved.name])
  const waiting = state.runs.filter((r) => r.status === "waiting").length
  const current = route.name === "release" ? "releases" : route.name
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches))
  const toggleTheme = () => {
    document.documentElement.dataset.theme = dark ? "light" : "dark"
    setDark(!dark)
  }
  return (
    <AppShell
      contentLabel={TITLES[route.name]}
      sidebar={
        <Sidebar
          current={current}
          rememberAs="pilot-sidebar"
          groups={[
            {
              items: [
                { id: "releases", label: "Releases", icon: "folder", href: href({ name: "releases" }) },
                { id: "agents", label: "Agents", icon: "bot", href: href({ name: "agents" }), ...(waiting > 0 ? { count: waiting } : {}) },
              ],
            },
            { label: "Workspace", items: [{ id: "settings", label: "Settings", icon: "settings", href: href({ name: "settings" }) }] },
          ]}
          onNavigate={(id) => navigate({ name: id === "settings" ? "settings" : id === "agents" ? "agents" : "releases" })}
          header={<Stack padding="sm"><Text style="heading.sm" truncate="end">{workspace.saved.name}</Text></Stack>}
          footer={<StatusDot label="Production healthy" tone="success" />}
        />
      }
      header={
        <TopNav
          title={TITLES[route.name]}
          actions={
            <>
              <Button label={dark ? "Light mode" : "Dark mode"} hideLabel iconStart={dark ? "sun" : "moon"} variant="tertiary" onPress={toggleTheme} />
              <Avatar name={ME} size="sm" />
            </>
          }
        />
      }
      assistant={<Assistant context={route.name === "settings" ? "settings" : "releases"} />}
    >
      {route.name === "releases" && <Releases navigate={navigate} />}
      {route.name === "release" && <ReleaseDetail id={route.id} navigate={navigate} />}
      {route.name === "settings" && <Settings />}
      {route.name === "agents" && <Agents navigate={navigate} />}
    </AppShell>
  )
}
