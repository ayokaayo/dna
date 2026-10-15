import { build } from "esbuild"
import { fileURLToPath } from "node:url"

await build({
  entryPoints: [fileURLToPath(new URL("../server/hosted.ts", import.meta.url))],
  outfile: fileURLToPath(new URL("../generated/hosted.mjs", import.meta.url)),
  bundle: true, platform: "node", format: "esm", target: "node22", minify: true,
})
