/**
 * Bundles the native preview into one HTML page at preview/dist/index.html: the
 * native components rendered in a browser through react-native-web, so they can
 * be seen without a device. It is a look, not a test: Yoga and the browser lay
 * out text slightly differently, and native-only behaviour (haptics, keyboard) is absent.
 */
import { build } from "esbuild"
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const result = await build({
  entryPoints: [join(here, "main.tsx")],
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
  logLevel: "warning",
})
const js = result.outputFiles[0]!.text.replaceAll("</script", "<\\/script")
const html = `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DNA Native Preview</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap">
<style>
html, body { margin: 0; }
body { font-family: system-ui, sans-serif; background: #ececec; color: #1a1a1a; }
#root { display: flex; flex-direction: column; min-height: 100vh; }
</style>
<div id="root"></div>
<script>${js}</script>
`
mkdirSync(join(here, "dist"), { recursive: true })
writeFileSync(join(here, "dist/index.html"), html)
console.log(`preview: ${join(here, "dist/index.html")} (${(html.length / 1024).toFixed(0)} KB)`)
