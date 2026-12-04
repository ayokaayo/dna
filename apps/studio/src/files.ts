import { compileLive } from "@dna/tokens/studio"
import type { Workspace } from "./workspace.ts"

export function exportWorkspace(workspace: Workspace, kind = "workspace") {
  const value = kind === "screen" ? workspace.screen : kind === "theme" ? workspace.theme : workspace
  const css = kind === "css"
  const content = css ? compileLive(workspace.theme, "canvas").css : JSON.stringify(value, null, 2)
  const url = URL.createObjectURL(new Blob([content], { type: css ? "text/css" : "application/json" }))
  const link = document.createElement("a")
  link.href = url; link.download = css ? "dna-theme.css" : `dna-${kind}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
