/** Bundles the playground into one self-contained HTML page at playground/dist/index.html. */
import { build } from "esbuild"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const result = await build({
  entryPoints: [join(here, "main.ts")],
  bundle: true,
  format: "iife",
  target: "es2022",
  minify: true,
  write: false,
  legalComments: "none",
})
const js = result.outputFiles[0]!.text.replaceAll("</script", "<\\/script")
const html = readFileSync(join(here, "template.html"), "utf8").replace("/*BUNDLE*/", () => js)
mkdirSync(join(here, "dist"), { recursive: true })
writeFileSync(join(here, "dist/index.html"), html)
console.log(`playground: ${(html.length / 1024).toFixed(0)} KB`)
