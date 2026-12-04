import "./bundle-server.ts"
import { build } from "esbuild"
import { fileURLToPath } from "node:url"
import { readFile, writeFile, mkdir } from "node:fs/promises"

const out = fileURLToPath(new URL("../public/generated/", import.meta.url))
await mkdir(out, { recursive: true })
await build({ entryPoints: [fileURLToPath(new URL("../src/canvas-entry.tsx", import.meta.url))], outfile: `${out}/canvas.js`, bundle: true, platform: "browser", format: "iife", target: "es2022", jsx: "automatic", minify: true, define: { "process.env.NODE_ENV": '"production"' } })
await writeFile(`${out}/canvas.css`, await readFile(fileURLToPath(new URL("../../../packages/web/dist/styles.css", import.meta.url))))
