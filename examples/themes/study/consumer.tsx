// Separate consumer: exported CSS is linked by index.html; native tokens are JSON.
// No studio, generator or preview imports belong in this bundle.
import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { Button, Grid, IconStyle, PageHeader, Section, Stack, Surface, Text, renderSpec } from "@dna/web"
import { DnaProvider, renderSpec as renderNative } from "@dna/native"
import type { NativeTheme } from "@dna/tokens/native"
import exported from "./generated/export/native.json"
import settings from "../../screens/account-settings.json"

function Consumer() {
  const [mode, setMode] = useState<"light" | "dark">("light")
  useEffect(() => { document.documentElement.dataset.theme = mode }, [mode])
  const theme = exported as NativeTheme
  return <main data-dna-theme="orbit" data-theme={mode} data-dna-root="" id="consumer">
    <IconStyle weight={theme.iconWeight}>
      <Surface background="canvas" padding="lg" radius="none">
        <Stack gap="xl">
          <PageHeader title="A theme outside the preview" description="The same account settings, rendered with exported Orbit CSS and native tokens." />
          <Stack direction="row" gap="md" align="center" wrap>
            <Button label={mode === "light" ? "Use dark appearance" : "Use light appearance"} onPress={() => setMode(mode === "light" ? "dark" : "light")} />
            <Text style="body.sm">Exported files supply the theme. No theme compiler runs here.</Text>
          </Stack>
          <Grid columns={2} gap="lg">
            <Section title="Web components"><div id="export-web">{renderSpec(settings.root)}</div></Section>
            <Section title="Native components in the browser"><div id="export-native"><DnaProvider theme={theme} mode={mode}>{renderNative(settings.root)}</DnaProvider></div></Section>
          </Grid>
        </Stack>
      </Surface>
    </IconStyle>
  </main>
}

createRoot(document.getElementById("root")!).render(<Consumer />)
