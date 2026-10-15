/** Four screens in the hash, so links, Back and reloads work with no server. */
import { useEffect, useState } from "react"

export type Route = { name: "releases" } | { name: "release"; id: string } | { name: "agents" } | { name: "settings" }

export function parse(hash: string): Route {
  const [, screen, id] = hash.replace(/^#/, "").split("/")
  if (screen === "settings") return { name: "settings" }
  if (screen === "agents") return { name: "agents" }
  if (screen === "releases" && id) return { name: "release", id: decodeURIComponent(id) }
  return { name: "releases" }
}

export function href(route: Route): string {
  if (route.name === "release") return `#/releases/${encodeURIComponent(route.id)}`
  return `#/${route.name}`
}

export function useRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState(() => parse(location.hash))
  useEffect(() => {
    const follow = () => setRoute(parse(location.hash))
    addEventListener("hashchange", follow)
    return () => removeEventListener("hashchange", follow)
  }, [])
  return [route, (next) => (location.hash = href(next))]
}
