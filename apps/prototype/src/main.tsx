import "@dna/web/styles.css"
import "./app.css"
import { showToast, ToastRegion, ThinkingDots, ThinkingMarkProvider } from "@dna/web"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./App.tsx"
import { NEXT_VERSION } from "./fixtures.ts"
import { useRoute } from "./router.ts"
import { SettingsProvider } from "./settings-store.tsx"
import { StoreProvider } from "./store.tsx"

function Root() {
  const [route, navigate] = useRoute()
  const published = () =>
    showToast({ title: `kaayo ${NEXT_VERSION} is live`, tone: "success", actionLabel: "View", onAction: () => navigate({ name: "release", id: NEXT_VERSION }) })
  return (
    <ThinkingMarkProvider mark={ThinkingDots}>
      <SettingsProvider>
        <StoreProvider onPublished={published}>
          <App route={route} navigate={navigate} />
          <ToastRegion />
        </StoreProvider>
      </SettingsProvider>
    </ThinkingMarkProvider>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
