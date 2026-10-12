/** Bundles the gallery into one self-contained HTML page at gallery/dist/index.html. */
import { build } from "esbuild"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { foundationsCss } from "./foundations.tsx"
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
const html = `<title>DNA Components</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&display=swap">
<style>${css}
body { background: var(--dna-color-bg-canvas); }
${foundationsCss}
${themesCss}
.theme-pick { inline-size: 12rem; max-inline-size: 100%; }
.st-grid { display: grid; grid-template-columns: 6rem repeat(5, minmax(0, 1fr)); gap: var(--dna-space-sm); align-items: end; overflow-x: auto; padding-block: var(--dna-space-xs); }
.ex-pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: var(--dna-space-lg); align-items: start; }
.ex-pair > * { min-width: 0; }
.msg-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: var(--dna-space-lg); }
.dna-gallery { max-width: 880px; margin: 0 auto; padding-inline: 16px; padding-block: 24px 64px; }
</style>
<div id="root"></div>
<script>${js}</script>
`
mkdirSync(join(here, "dist"), { recursive: true })
writeFileSync(join(here, "dist/index.html"), html)
console.log(`gallery: ${(html.length / 1024).toFixed(0)} KB`)
