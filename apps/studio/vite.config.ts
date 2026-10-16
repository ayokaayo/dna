import { readFile } from "node:fs/promises"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { localAssistant } from "./server/local.ts"

export default defineConfig({
  plugins: [react(), localAssistant(), {
    name: "dna-legacy-library",
    configureServer(server) {
      server.middlewares.use("/library-legacy", async (_req, res) => {
        try { res.setHeader("content-type", "text/html"); res.end(await readFile(new URL("../../packages/web/gallery/dist/site/index.html", import.meta.url))) }
        catch { res.statusCode = 503; res.end("Run pnpm --filter @dna/web gallery:site to build the full reference library.") }
      })
    },
  }],
  server: { host: "127.0.0.1", port: 4310, strictPort: true, cors: false, allowedHosts: ["localhost", "127.0.0.1"] },
})
