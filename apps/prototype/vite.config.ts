import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// Relative base, so the build opens from any folder or host path.
export default defineConfig({ base: "./", plugins: [react()] })
