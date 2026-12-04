/**
 * Draws what an agent produced and measures it: a React screen is bundled with esbuild and mounted on an
 * empty page (inside a DNA root with the stylesheet for react-dna); a spec goes through @dna/preview, the
 * same renderer as `dna shot`. Each page is audited with axe-core in Chromium and screenshotted.
 */
import { chromiumPath, previewHtml } from "@dna/preview"
import { build } from "esbuild"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import type { Browser } from "playwright-core"
import { REACT, REACT_DOM } from "./workspace.ts"

export type Mode = "light" | "dark"
const require = createRequire(import.meta.url)
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8")
const webCss = () => readFileSync(require.resolve("@dna/web/styles.css"), "utf8")

const FONTS = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400&display=swap">`

/** Bundles src/Screen.tsx and returns one page that mounts it. Throws with esbuild's message when it does not build. */
export async function reactPage(ws: string, dna: boolean, mode: Mode): Promise<string> {
  const entry = `
    import { createRoot } from "react-dom/client"
    import * as mod from "./src/Screen.tsx"
    const Screen = mod.Screen ?? mod.default
    if (typeof Screen !== "function") throw new Error("src/Screen.tsx exports no Screen component")
    createRoot(document.getElementById("root")).render(<Screen />)
  `
  const result = await build({
    stdin: { contents: entry, resolveDir: ws, loader: "tsx", sourcefile: "entry.tsx" },
    absWorkingDir: ws,
    bundle: true,
    write: false,
    outdir: "out",
    format: "iife",
    target: "es2022",
    jsx: "automatic",
    alias: { react: REACT, "react-dom": REACT_DOM },
    define: { "process.env.NODE_ENV": '"production"' },
    loader: { ".css": "css", ".svg": "dataurl", ".png": "dataurl", ".jpg": "dataurl" },
    logLevel: "silent",
    legalComments: "none",
  })
  const js = result.outputFiles.find((f) => f.path.endsWith(".js"))?.text ?? ""
  const css = (dna ? webCss() : "") + (result.outputFiles.find((f) => f.path.endsWith(".css"))?.text ?? "")
  // The same stage as the preview gives a spec: a canvas with 24px around the screen.
  const root = dna
    ? `<div id="root" data-dna-root="" style="min-height:100vh;padding:24px;box-sizing:border-box;background:var(--dna-color-bg-canvas)"></div>`
    : `<div id="root" style="min-height:100vh;padding:24px;box-sizing:border-box"></div>`
  return `<!doctype html><html lang="en" data-theme="${mode}" class="${mode}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Screen</title>${FONTS}<style>html,body{margin:0}${css}</style></head><body>${root}<script>${js.replaceAll("</script", "<\\/script")}</script></body></html>`
}

export const specPage = (spec: unknown, mode: Mode, show: "web" | "native") => previewHtml({ spec, file: "screen.json", mode, show })

export interface Audit {
  violations: Array<{ id: string; impact: string; nodes: number }>
  pageErrors: string[]
  png: Buffer
}

const AXE_OPTIONS = {
  runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
  rules: { region: { enabled: false } },
}

export class Auditor {
  private constructor(private browser: Browser) {}

  static async open(): Promise<Auditor> {
    const { chromium } = await import("playwright-core")
    const executablePath = chromiumPath()
    return new Auditor(await chromium.launch(executablePath ? { executablePath } : {}))
  }

  /** `within` is the CSS selector of the part of the page that is the screen; the rest is the harness. */
  async audit(html: string, mode: Mode, within: string, width = 1280): Promise<Audit> {
    const page = await this.browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1, colorScheme: mode })
    const pageErrors: string[] = []
    page.on("pageerror", (e) => pageErrors.push(e.message))
    page.on("console", (m) => m.type() === "error" && pageErrors.push(m.text()))
    try {
      await page.setContent(html, { waitUntil: "load" })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(300)
      await page.addScriptTag({ content: axeSource })
      const violations = await page.evaluate(
        async ([selector, options]) => {
          const target = document.querySelector(selector as string) ?? document.body
          const result = await (window as unknown as { axe: { run: (t: Element, o: unknown) => Promise<{ violations: Array<{ id: string; impact: string; nodes: unknown[] }> }> } }).axe.run(target, options)
          return result.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }))
        },
        [within, AXE_OPTIONS] as const,
      )
      const png = await page.screenshot({ fullPage: true })
      return { violations, pageErrors, png }
    } finally {
      await page.close()
    }
  }

  close = () => this.browser.close()
}
