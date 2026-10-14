/**
 * The preview page, bundled for the browser. It reads the spec the server
 * embedded, validates it, and draws it twice: with the web components at
 * desktop width, and with the native components through react-native-web in a
 * phone frame. When the spec has issues it shows them instead of a half-drawn
 * screen, so an agent looking at a screenshot sees what to fix.
 */
import { validateScreen, type ScreenSpec, type SpecIssue } from "@dna/contracts"
import { DnaProvider, renderSpec as renderNative, useTheme } from "@dna/native"
import type { ReactNode } from "react"
import { View } from "react-native"
import { defaultTheme } from "@dna/tokens"
import { checkTheme, type ThemeIssue } from "@dna/tokens/studio"
import { IconStyle, renderSpec as renderWeb, ToastRegion } from "@dna/web"
import { createRoot } from "react-dom/client"

export interface PreviewData {
  spec: unknown
  file: string
  mode: "light" | "dark"
  /** Which panes to draw. */
  show: "both" | "web" | "native"
  /** Theme parameters (a *.theme.json) to draw with instead of the default theme. */
  theme?: unknown
}

declare global {
  interface Window {
    __DNA_PREVIEW__: PreviewData
  }
}

const PHONE = 390
/** Components that are a whole app frame rather than content to lay out in a page. */
const FRAMES = new Set(["AppShell"])

function ThemeIssues({ issues }: { issues: ThemeIssue[] }) {
  return (
    <section className="issues" aria-label="Theme issues">
      <h1>
        {issues.length} issue{issues.length === 1 ? "" : "s"} in the theme
      </h1>
      <ol>
        {issues.map((issue, i) => (
          <li key={i}>
            <code>{issue.path}</code> {issue.message}
          </li>
        ))}
      </ol>
    </section>
  )
}

function Issues({ issues }: { issues: SpecIssue[] }) {
  return (
    <section className="issues" aria-label="Spec issues">
      <h1>
        {issues.length} issue{issues.length === 1 ? "" : "s"} in the spec
      </h1>
      <ol>
        {issues.map((issue, i) => (
          <li key={i}>
            <code>{issue.path}</code> <strong>[{issue.code}]</strong> {issue.message}
          </li>
        ))}
      </ol>
    </section>
  )
}

/** The phone's screen: the theme's canvas, and screen padding unless the spec is a whole app frame. */
function Phone({ frame, children }: { frame: boolean; children: ReactNode }) {
  const { color, tokens } = useTheme()
  return <View style={{ flex: 1, padding: frame ? 0 : tokens.space.md, backgroundColor: color.bg.canvas }}>{children}</View>
}

function Preview({ spec, file, mode, show, theme }: PreviewData) {
  // Made in the page, through the same generator as the build.
  const minted = theme === undefined ? undefined : checkTheme(theme)
  if (minted && !minted.ok) return <ThemeIssues issues={minted.issues} />
  const issues = validateScreen(spec)
  if (issues.length) return <Issues issues={issues} />
  const root = (spec as ScreenSpec).root as Parameters<typeof renderWeb>[0]
  // A shell fills its parent's height, so it gets a window-sized pane with no padding of its own.
  const frame = FRAMES.has(root.type)
  const live = minted?.theme
  const web = renderWeb(root)
  return (
    <main className="panes">
      {live && <style>{live.css}</style>}
      <p className="file">
        {file}
        {live && ` · theme ${live.generated.name}`}
      </p>
      <div className="row">
        {show !== "native" && (
          <section className={`pane web${frame ? " frame" : ""}`} aria-label="Web" data-dna-theme={live?.generated.name ?? defaultTheme} data-theme={mode} data-dna-root="">
            {live ? <IconStyle weight={live.native.iconWeight}>{web}</IconStyle> : web}
            <ToastRegion />
          </section>
        )}
        {show !== "web" && (
          <section className="pane phone" aria-label="Phone" style={{ width: PHONE }}>
            <DnaProvider mode={mode} {...(live && { theme: live.native })}>
              <Phone frame={frame}>{renderNative(root as Parameters<typeof renderNative>[0])}</Phone>
            </DnaProvider>
          </section>
        )}
      </div>
    </main>
  )
}

document.documentElement.dataset.mode = window.__DNA_PREVIEW__.mode
createRoot(document.getElementById("root")!).render(<Preview {...window.__DNA_PREVIEW__} />)
