import type { ScreenSpec } from "@dna/contracts"
import type { ThemeParamsInput } from "@dna/tokens/studio"
import dashboard from "../../../examples/themes/demo/dashboard.json"
import form from "../../../examples/themes/demo/form.json"
import onboarding from "../../../examples/expressive/onboarding.json"
import files from "../../../examples/expressive/files.json"
import zero from "../../../packages/tokens/src/themes/zero.theme.json"
import punch from "../../../examples/themes/punch.theme.json"
import orbit from "../../../examples/themes/orbit.theme.json"
import type { Workspace } from "./workspace.ts"

export const themes = { zero, punch, orbit } as Record<"zero" | "punch" | "orbit", ThemeParamsInput>
export const screens: Record<string, { name: string; spec: ScreenSpec }> = {
  dashboard: { name: "Project dashboard", spec: dashboard as ScreenSpec },
  form: { name: "Workspace settings", spec: form as ScreenSpec },
  onboarding: { name: "Team onboarding", spec: onboarding as ScreenSpec },
  files: { name: "Files and people", spec: files as ScreenSpec },
}
export const initialWorkspace: Workspace = { version: 1, screen: screens.dashboard!.spec, theme: themes.zero }
