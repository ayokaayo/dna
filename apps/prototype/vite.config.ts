import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// Relative base, so the build opens from any folder or host path. The CSS is minified with esbuild because
// lightningcss rejects the var() media queries in Tailwind's unused .container rule in @dna/web's stylesheet.
export default defineConfig({ base: "./", plugins: [react()], build: { cssMinify: "esbuild" } })
