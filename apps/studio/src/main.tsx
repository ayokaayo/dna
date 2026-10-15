import { createRoot } from "react-dom/client"
import { ThinkingDots, ThinkingMarkProvider } from "@dna/web"
import "@dna/web/styles.css"
import { App } from "./App.tsx"
import "./studio.css"

createRoot(document.getElementById("root")!).render(<ThinkingMarkProvider mark={ThinkingDots}><App /></ThinkingMarkProvider>)
