/**
 * Gallery: the foundations (every atom-level token) and every contract
 * example rendered by the web renderer. It doubles as the page visual
 * snapshots are taken from.
 */
import { StrictMode, useEffect, useMemo, useState } from "react"
import { createRoot } from "react-dom/client"
import { Button, Icon, IconStyle, Select, Stack, Text, ToastRegion, type CatalogName } from "../src/index.ts"
import { Foundations, themes as builtThemes, type ThemeFile } from "./foundations.tsx"
import { localStore, openThemeStore, type SavedTheme, type ThemeStore } from "./theme-store.ts"
import { Catalog, ComponentPage, OrganismPage, Sidebar, hashOf, routeFromHash, type Route } from "./library.tsx"
import { REACTIONS, ReactionsGuide } from "./reactions.tsx"
import { Themes, ZERO, tryCompile, useFonts, withDefaults, type Params } from "./themes.tsx"

function PageHead({ title, about }: { title: string; about: string }) {
  return (
    <header className="lib-page-head">
      <Text style="heading.lg" level={2}>{title}</Text>
      <p className="lib-lede">{about}</p>
    </header>
  )
}

// Light by default, whatever the system says; the sun and moon button switches.
if (!document.documentElement.dataset.theme) document.documentElement.dataset.theme = "light"

function Gallery() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark")
  const [route, setRoute] = useState<Route>(() => routeFromHash(location.hash))
  const [navOpen, setNavOpen] = useState(false)
  // Back, forward and pasted links change the hash; in-page navigation replaces it without an event.
  useEffect(() => {
    const follow = () => setRoute(routeFromHash(location.hash))
    addEventListener("hashchange", follow)
    return () => removeEventListener("hashchange", follow)
  }, [])
  const [store, setStore] = useState<ThemeStore>(localStore)
  const [saved, setSaved] = useState<SavedTheme[]>([])
  const [active, setActive] = useState("zero")
  const [draft, setDraftState] = useState<Params>(() => structuredClone(ZERO))
  const [revision, setRevision] = useState(0)

  // Saved themes: this browser first, then the shared store once the viewer's runtime answers.
  useEffect(() => {
    let alive = true
    void openThemeStore().then((s) => alive && s.kind === "shared" && setStore(s))
    return () => {
      alive = false
    }
  }, [])
  useEffect(() => store.subscribe(setSaved), [store])

  // The theme in use across the gallery: zero from the build, or a saved theme compiled live.
  const activeTheme = active === "zero" ? undefined : saved.find((t) => t.name === active)
  const activeLive = useMemo(() => {
    if (!activeTheme) return null
    const r = tryCompile(withDefaults(activeTheme.params), "active")
    return r.ok ? r.live : null
  }, [activeTheme])
  useEffect(() => {
    if (active !== "zero" && !activeTheme && saved.length > 0) setActive("zero")
  }, [active, activeTheme, saved])
  useEffect(() => {
    if (activeLive) document.documentElement.dataset.dnaTheme = "active"
    else delete document.documentElement.dataset.dnaTheme
  }, [activeLive])
  const activeParams = activeTheme ? withDefaults(activeTheme.params) : ZERO
  useFonts([...activeParams.type.text.slice(0, 1), ...activeParams.type.heading.slice(0, 1)])
  const foundation: ThemeFile = activeLive
    ? { params: { name: active, description: activeParams.description ?? "" }, shared: activeLive.shared as ThemeFile["shared"], modes: activeLive.modes as ThemeFile["modes"], contrast: activeLive.generated.contrast }
    : builtThemes.zero!

  const toggle = () => {
    document.documentElement.dataset.theme = dark ? "light" : "dark"
    setDark(!dark)
  }
  const go = (next: Route) => {
    setRoute(next)
    setNavOpen(false)
    history.replaceState(null, "", hashOf(next))
    document.querySelector(".lib-main")?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0 })
  }
  const load = (p: Params) => {
    setDraftState(p)
    setRevision((r) => r + 1)
  }
  return (
    <IconStyle weight={activeParams.icons.weight}>
      <div className="lib" {...(navOpen && { "data-nav-open": "" })}>
        <header className="lib-header">
          <span className="lib-brand">
            <span className="lib-menu">
              <Button label={navOpen ? "Close menu" : "Menu"} hideLabel size="sm" iconStart={navOpen ? "x" : "menu"} onPress={() => setNavOpen(!navOpen)} />
            </span>
            <span className="lib-logo">
              <Icon name="dna" size="lg" />
              <Text style="heading.sm" level={1}>DNA</Text>
            </span>
            <span className="lib-theme-tag">{`Theme ${active}`}</span>
          </span>
          <span className="lib-header-tools">
            <span className="theme-pick">
              <Select
                key={`${active}|${saved.map((t) => t.name).join(",")}`}
                label="Theme in use"
                hideLabel
                size="sm"
                options={[{ value: "zero", label: "zero" }, ...saved.map((t) => ({ value: t.name, label: t.name }))]}
                defaultValue={activeTheme ? active : "zero"}
                onChange={setActive}
              />
            </span>
            <Button label={dark ? "Switch to light" : "Switch to dark"} hideLabel size="sm" iconStart={dark ? "sun" : "moon"} onPress={toggle} />
          </span>
        </header>
        <aside className="lib-side">
          <Sidebar route={route} go={go} />
        </aside>
        <main className="lib-main">
          {route.kind === "elements" && (
            <div className="lib-page" data-wide="">
              <PageHead title="Elements" about="The periodic table DNA builds from: every token, the smallest values everything else is made of. Change them through a mutation, never by hand." />
              <Foundations t={foundation} mode={dark ? "dark" : "light"} />
            </div>
          )}
          {route.kind === "mutations" && (
            <div className="lib-page" data-wide="">
              <PageHead title="Mutations" about="Macro controls that rewrite the elements, so every atom, molecule and compound changes at once. Save a mutation, then let the whole library live in it." />
            <Themes
              store={store}
              saved={saved}
              active={active}
              onApply={setActive}
              draft={draft}
              setDraft={(f) => setDraftState(f)}
              revision={revision}
              load={load}
            />
            </div>
          )}
          {route.kind === "catalog" && <Catalog go={go} />}
          {route.kind === "reactions" && (
            <ReactionsGuide
              componentLinks={
                <Stack direction="row" gap="xs" wrap>
                  {(Object.keys(REACTIONS) as CatalogName[]).map((name) => (
                    <Button key={name} label={name} size="sm" onPress={() => go({ kind: "component", name, sub: "reactions" })} />
                  ))}
                </Stack>
              }
            />
          )}
          {route.kind === "component" && <ComponentPage key={route.name} name={route.name} sub={route.sub} go={go} />}
          {route.kind === "organism" && <OrganismPage key={route.id} id={route.id} />}
        </main>
        <ToastRegion />
        {activeLive && <style>{activeLive.css}</style>}
      </div>
    </IconStyle>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Gallery />
  </StrictMode>,
)
