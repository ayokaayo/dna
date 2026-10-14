/** The frame: Meridian's sidebar and top bar around three screens, with the release assistant docked beside them. */
import { AppShell, Avatar, Button, Menu, Sidebar, StatusDot, TopNav } from "@dna/web"
import { useState } from "react"
import { Assistant } from "./Assistant.tsx"
import { ME } from "./fixtures.ts"
import { href, type Route } from "./router.ts"
import { Agents } from "./screens/Agents.tsx"
import { ReleaseDetail } from "./screens/ReleaseDetail.tsx"
import { Releases } from "./screens/Releases.tsx"
import { useStore } from "./store.tsx"

const TITLES: Record<Route["name"], string> = { releases: "Releases", release: "Releases", agents: "Agents" }

export function App({ route, navigate }: { route: Route; navigate: (route: Route) => void }) {
  const { state } = useStore()
  const waiting = state.runs.filter((r) => r.status === "waiting").length
  const current = route.name === "agents" ? "agents" : "releases"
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
            { label: "Workspace", items: [{ id: "settings", label: "Settings", icon: "settings", href: "#/settings", isDisabled: true }] },
          ]}
          onNavigate={(id) => navigate(id === "agents" ? { name: "agents" } : { name: "releases" })}
          header={<Menu label="Meridian" iconStart="users" variant="tertiary" items={[{ id: "meridian", label: "Meridian" }]} />}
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
      assistant={<Assistant />}
    >
      {route.name === "releases" && <Releases navigate={navigate} />}
      {route.name === "release" && <ReleaseDetail id={route.id} navigate={navigate} />}
      {route.name === "agents" && <Agents navigate={navigate} />}
    </AppShell>
  )
}
