/**
 * The native preview page: every contract example drawn by the native
 * components on a phone-width screen, in light and dark side by side.
 * #c-Name shows one component; the page lists the AI components first.
 */
import { catalog, type Contract } from "@dna/contracts"
import { createRoot } from "react-dom/client"
import { useEffect, useState } from "react"
import { ScrollView, Text, View } from "react-native"
import { AiMark, Badge, Button, Checkbox, Counter, DnaProvider, Kbd, renderSpec, Switch, ToastRegion, ToolCall, useTheme } from "../src/index.ts"
import type { CatalogName } from "../src/spec.tsx"

const names = Object.keys(catalog) as CatalogName[]
const firstAi = names.indexOf("AiMark")
const groups = [
  { title: "AI", names: names.slice(firstAi) },
  { title: "Core", names: names.slice(0, firstAi) },
]
const PHONE = 390
const WIDE = 820

function Screen({ children, width = PHONE }: { children: React.ReactNode; width?: number }) {
  const { color, tokens } = useTheme()
  return (
    <View style={{ width, padding: tokens.space.md, backgroundColor: color.bg.canvas, borderRadius: 24, overflow: "hidden" }}>
      {children}
    </View>
  )
}

function Example({ name, index }: { name: CatalogName; index: number }) {
  const contract = catalog[name] as Contract
  const ex = contract.examples[index]!
  const node = { type: name, props: ex.props as Record<string, unknown>, ...(ex.slots && { slots: ex.slots }) }
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 13, color: "#555" }}>{ex.name}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
        {(["light", "dark"] as const).map((mode) => (
          <DnaProvider key={mode} mode={mode}>
            <Screen>{renderSpec(node)}</Screen>
          </DnaProvider>
        ))}
      </View>
    </View>
  )
}

/** #rows: hugging pieces in a 56pt bar centred on its cross axis; each should sit on the bar's midline. */
function Rows() {
  const { color } = useTheme()
  return (
    <Screen width={WIDE}>
      <View testID="rows" style={{ flexDirection: "row", alignItems: "center", gap: 12, height: 56, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.border.default }}>
        <Badge label="Draft" />
        <Counter value={4} />
        <Kbd keys={["cmd", "K"]} />
        <AiMark label="AI" />
        <Switch label="On" />
        <Checkbox label="Pick" />
        <ToolCall name="Read file" status="done" />
        <Button label="Save" size="sm" />
      </View>
    </Screen>
  )
}

function useHash() {
  const [hash, setHash] = useState(() => location.hash.slice(1))
  useEffect(() => {
    const on = () => setHash(location.hash.slice(1))
    addEventListener("hashchange", on)
    return () => removeEventListener("hashchange", on)
  }, [])
  return hash
}

function Preview() {
  const hash = useHash()
  if (hash === "rows") return <DnaProvider mode="light"><Rows /></DnaProvider>
  const only = hash.startsWith("c-") ? (hash.slice(2) as CatalogName) : null
  const shown = only && only in catalog ? [{ title: "", names: [only] }] : groups
  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 40 }}>
      <Text role="heading" aria-level={1} style={{ fontSize: 22, fontWeight: "600" }}>DNA native preview</Text>
      {shown.map((g) => (
        <View key={g.title} style={{ gap: 32 }}>
          {g.title ? <Text role="heading" aria-level={2} style={{ fontSize: 18, fontWeight: "600" }}>{g.title}</Text> : null}
          {g.names.map((name) => (
            <View key={name} nativeID={`c-${name}`} style={{ gap: 12 }}>
              <Text role="heading" aria-level={3} style={{ fontSize: 16, fontWeight: "600" }}>{name}</Text>
              {(catalog[name] as Contract).examples.map((_, i) => <Example key={i} name={name} index={i} />)}
            </View>
          ))}
        </View>
      ))}
      <ToastRegion />
    </ScrollView>
  )
}

createRoot(document.getElementById("root")!).render(<Preview />)
