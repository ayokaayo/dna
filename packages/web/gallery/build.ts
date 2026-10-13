/** Bundles the gallery into one self-contained HTML page at gallery/dist/index.html. */
import { build } from "esbuild"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { foundationsCss } from "./foundations.tsx"
import { libraryCss } from "./library.tsx"
import { reactionsCss } from "./reactions.tsx"
import { themesCss } from "./themes.tsx"

const here = dirname(fileURLToPath(import.meta.url))
const result = await build({
  entryPoints: [join(here, "main.tsx")],
  bundle: true,
  format: "iife",
  target: "es2022",
  minify: true,
  write: false,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "none",
})
const js = result.outputFiles[0]!.text.replaceAll("</script", "<\\/script")
const css = readFileSync(join(here, "../dist/styles.css"), "utf8")
const html = `<title>DNA Library</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&display=swap">
<style>${css}
body { background: var(--dna-color-bg-canvas); }
${foundationsCss}
${themesCss}
${libraryCss}
${reactionsCss}
.theme-pick { display: inline-flex; max-inline-size: 12rem; }
.ex-ghost { max-width: 28rem; min-width: 0; }
</style>
<div id="root"></div>
<script>${js}</script>
`
mkdirSync(join(here, "dist"), { recursive: true })
writeFileSync(join(here, "dist/index.html"), html)
// The same page as a whole document, for hosting on the web (miguelangelo.tech/dna). It stays out of search while DNA is a prototype.
const site = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' fill='%23111'/%3E%3Cpath d='M5 4h3a4 4 0 0 1 0 8H5z' fill='%23fff'/%3E%3C/svg%3E">
<meta name="description" content="DNA, an AI-first design system for web and React Native: its atoms, molecules, compounds and organisms, with their contracts.">
${html.replace("<div id=\"root\">", "</head>\n<body>\n<div id=\"root\">")}</body>
</html>
`
mkdirSync(join(here, "dist/site"), { recursive: true })
writeFileSync(join(here, "dist/site/index.html"), site)
console.log(`gallery: ${(html.length / 1024).toFixed(0)} KB`)
