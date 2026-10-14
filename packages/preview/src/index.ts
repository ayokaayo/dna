/**
 * Preview for agents and people: a DNA screen spec drawn on web and phone side
 * by side, as one self-contained HTML page (previewHtml), a live page that
 * reloads when the spec file changes (servePreview), or a PNG (screenshot).
 */
import { build } from "esbuild"
import { existsSync, readFileSync, watch } from "node:fs"
import { createServer, type Server } from "node:http"
import { createRequire } from "node:module"
import { basename, dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import type { PreviewData } from "./page.tsx"

export type { PreviewData }

const here = dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)

let bundle: Promise<string> | undefined

/** The page's script, built once per process: both renderers, with react-native mapped to react-native-web. */
function script(): Promise<string> {
  bundle ??= build({
    entryPoints: [join(here, "page.tsx")],
    // Aliases resolve from the working directory, so pin it here, where react-native-web is a dependency.
    absWorkingDir: join(here, ".."),
    bundle: true,
    format: "iife",
    target: "es2022",
    minify: true,
    write: false,
    jsx: "automatic",
    resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".jsx", ".json"],
    mainFields: ["browser", "module", "main"],
    alias: { "react-native": "react-native-web", "expo-blur": join(here, "blur.web.tsx") },
    loader: { ".js": "jsx" },
    define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "globalThis" },
    legalComments: "none",
    logLevel: "error",
  }).then((r) => r.outputFiles[0]!.text.replaceAll("</script", "<\\/script"))
  return bundle
}

function webCss(): string {
  let css: string
  try {
    css = require.resolve("@dna/web/styles.css")
  } catch {
    css = ""
  }
  if (!css || !existsSync(css)) throw new Error("DNA's web styles are not built yet: run pnpm --filter @dna/web build")
  return readFileSync(css, "utf8")
}

const PAGE_CSS = `
html, body { margin: 0; }
body { background: #e9e9e9; font-family: Inter, system-ui, sans-serif; }
[data-mode="dark"] body { background: #1f1f1f; }
[data-mode="dark"] .file { color: #aaa; }
.panes { padding: 24px; }
.file { margin: 0 0 12px; font: 12px "IBM Plex Mono", monospace; color: #555; }
.row { display: flex; gap: 24px; align-items: flex-start; }
.pane { border-radius: 16px; overflow: hidden; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.08); }
.web { flex: 1; min-width: 0; min-height: 640px; background: var(--dna-color-bg-canvas); padding: 24px; }
.web.frame { padding: 0; height: 844px; min-height: 0; }
.phone { flex: none; height: 844px; display: flex; border-radius: 40px; }
.issues { padding: 24px; font: 14px/1.5 Inter, system-ui, sans-serif; color: #1a1a1a; }
.issues h1 { font-size: 18px; margin: 0 0 12px; color: #b3261e; }
.issues code { font-family: "IBM Plex Mono", monospace; background: #fff; padding: 1px 4px; border-radius: 4px; }
`

/** One self-contained HTML page showing the spec. `reload` adds a script that reloads when the server says the file changed. */
export async function previewHtml(data: PreviewData, options: { reload?: boolean } = {}): Promise<string> {
  const json = JSON.stringify(data).replaceAll("<", "\\u003c")
  const reload = options.reload ? `<script>new EventSource("/events").onmessage = () => location.reload()</script>` : ""
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DNA preview: ${data.file.replaceAll("<", "&lt;")}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap">
<style>${webCss()}${PAGE_CSS}</style>
</head>
<body>
<div id="root"></div>
<script>window.__DNA_PREVIEW__ = ${json}</script>
<script>${await script()}</script>
${reload}
</body>
</html>
`
}

/** Reads a spec file; a file that isn't JSON becomes a value the validator reports as invalid. */
export function readSpec(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, "utf8"))
  } catch {
    return null
  }
}

/** Serves a live preview of a spec file at http://localhost:port, reloading the page whenever the file changes. */
export function servePreview(file: string, options: { port?: number; mode?: PreviewData["mode"]; show?: PreviewData["show"]; label?: string } = {}): Promise<Server> {
  const clients = new Set<import("node:http").ServerResponse>()
  const server = createServer(async (req, res) => {
    if (req.url === "/events") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" })
      res.write(": connected\n\n")
      clients.add(res)
      req.on("close", () => clients.delete(res))
      return
    }
    try {
      const html = await previewHtml(
        { spec: readSpec(file), file: options.label ?? file, mode: options.mode ?? "light", show: options.show ?? "both" },
        { reload: true },
      )
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html)
    } catch (e) {
      res.writeHead(500, { "content-type": "text/plain" }).end((e as Error).message)
    }
  })
  let timer: NodeJS.Timeout | undefined
  // The folder, not the file: editors and agents often save by replacing the file, which ends a watch on it.
  const watcher = watch(dirname(file), (_, name) => {
    if (name !== basename(file)) return
    clearTimeout(timer)
    timer = setTimeout(() => clients.forEach((c) => c.write("data: changed\n\n")), 50)
  })
  server.on("close", () => watcher.close())
  return new Promise((resolve) => server.listen(options.port ?? 4300, () => resolve(server)))
}

/** Where to find Chromium: DNA_CHROMIUM, Playwright's shared browsers folder, then a system Chrome or Chromium. */
export function chromiumPath(): string | undefined {
  if (process.env.DNA_CHROMIUM) return process.env.DNA_CHROMIUM
  const shared = process.env.PLAYWRIGHT_BROWSERS_PATH && join(process.env.PLAYWRIGHT_BROWSERS_PATH, "chromium")
  return [shared, "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(
    (path) => path && existsSync(path),
  ) || undefined
}

/** Renders the spec and returns a PNG of the whole page. Needs Chrome or Chromium (see chromiumPath); otherwise Playwright's own, from npx playwright install chromium. */
export async function screenshot(data: PreviewData, options: { width?: number } = {}): Promise<Buffer> {
  const { chromium } = await import("playwright-core")
  const executablePath = chromiumPath()
  const browser = await chromium.launch(executablePath ? { executablePath } : {})
  try {
    const page = await browser.newPage({ viewport: { width: options.width ?? 1440, height: 900 }, deviceScaleFactor: 1 })
    await page.setContent(await previewHtml(data), { waitUntil: "load" })
    await page.evaluate(() => document.fonts.ready)
    return await page.screenshot({ fullPage: true })
  } finally {
    await browser.close()
  }
}
