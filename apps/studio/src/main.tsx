import { createRoot } from "react-dom/client"
import "@dna/web/styles.css"
import { App } from "./App.tsx"
import "./studio.css"
import { portfolioCss } from "./portfolio.ts"

document.documentElement.dataset.dnaTheme = "portfolio"
const theme = document.createElement("style")
theme.textContent = portfolioCss
document.head.append(theme)

createRoot(document.getElementById("root")!).render(<App />)
