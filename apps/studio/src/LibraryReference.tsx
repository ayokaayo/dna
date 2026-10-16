import { useMemo } from "react"
import { Button, Card, Grid, Stack, Text } from "@dna/web"
import { ThemeParams } from "@dna/tokens/studio"
import { Foundations, foundationsCss, themes as tokenThemes } from "../../../packages/web/gallery/foundations.tsx"
import { ReactionsGuide, reactionsCss, REACTIONS } from "../../../packages/web/gallery/reactions.tsx"
import { JsonView } from "./JsonView.tsx"
import { Preview } from "./Preview.tsx"
import { themes } from "./fixtures.ts"
import type { Studio } from "./useWorkspace.ts"

export function LibraryReference({ section, studio: s, mode }: { section: string; studio: Studio; mode: "light" | "dark" }) {
  const previews = useMemo(() => Object.entries(themes).map(([name, theme]) => ({ name, theme, workspace: { ...s.workspace, theme: ThemeParams.parse(theme) } })), [s.workspace.screen])
  if (section === "elements") return <Stack gap="lg">
    <style>{foundationsCss}</style>
    <Stack gap="xs"><Text style="heading.lg" level={1}>Elements</Text><Text color="muted">The foundations of Zero. Type, colour, space and motion become a shared language across every component.</Text></Stack>
    <div data-dna-theme="zero"><Foundations t={tokenThemes.zero!} mode={mode} /></div>
  </Stack>
  if (section === "reactions") return <div data-dna-theme="zero"><style>{reactionsCss}</style><ReactionsGuide componentLinks={<Stack direction="row" gap="xs" wrap>{Object.keys(REACTIONS).map(name => <a className="studio-link" key={name} href={`#/library/${name}`}>{name}</a>)}</Stack>} /></div>
  return <Stack gap="lg">
    <Stack gap="xs"><Text style="heading.lg" level={1}>Mutations</Text><Text color="muted">One screen, three expressions. Themes change the parameters; the components and their contracts stay the same.</Text></Stack>
    <div className="studio-mutations">{previews.map(({ name, theme, workspace }) => <Stack key={name} gap="sm">
      <div className="studio-mutation-preview"><Preview workspace={workspace} mode="light" fit fill /></div>
      <Card title={name[0]!.toUpperCase() + name.slice(1)} description={name === "zero" ? "A neutral control. Clear typography and quiet surfaces." : name === "punch" ? "Strong borders, sharp corners and a confident accent." : "A warm product workspace with softer surfaces."} actions={<Button label={`Try ${name} in canvas`} iconEnd="arrow-right" onPress={() => s.stage({ ...s.workspace, theme }, `${name} theme`, "Compare this mutation with your applied workspace.")} />} />
    </Stack>)}</div>
    <Grid columns={3}><Card title="Choose the inputs" description="Colour, typography, shape, space, depth and motion describe the theme." /><Card title="Generate the system" description="DNA derives the tokens and checks text-role contrast in both modes." /><Card title="See it in use" description="The same components show the result. Adjust with the assistant or manual controls, then apply." /></Grid>
    <details className="studio-details"><summary>Complete theme parameter contract</summary><JsonView value={ThemeParams.toJSONSchema()} filename="theme.schema.json" /></details>
    <details className="studio-details"><summary>Current workspace parameters</summary><JsonView value={s.workspace.theme} filename="theme.json" /></details>
  </Stack>
}
