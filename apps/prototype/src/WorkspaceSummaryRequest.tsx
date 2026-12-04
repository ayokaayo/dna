import type { ScreenSpec } from "@dna/contracts"
import { useRef } from "react"
import { Banner, Button, DiffReview, Section, Stack, renderSpec, useAssistant } from "@dna/web"
import { useSettings } from "./settings-store.tsx"
import { buildSummary, summaryLines, summaryRegion } from "./settings-summary.ts"

export function SummaryDecision({ candidate, decision, onDecide }: {
  candidate: ScreenSpec
  decision: "pending" | "accepted" | "rejected"
  onDecide: (decision: "pending" | "accepted" | "rejected") => void
}) {
  if (summaryRegion(candidate, decision).issues.length) return <Banner tone="danger" title="Summary couldn't be added" description="The proposed layout doesn't meet DNA's contracts. Your settings and edits are unchanged." />
  return <Stack gap="md">
    <Section title="Preview" description={decision === "accepted" ? "Added above your settings. Undo removes it." : "Not added yet. Accept the change below to place this card above your settings."}>
      {renderSpec(candidate.root)}
    </Section>
    <DiffReview
      title="Add a workspace summary"
      description="Add a card above Settings showing your saved name, URL and access. It updates when you save. Reject or Undo removes it."
      files={[{ path: "settings-summary.json (in memory)", hunks: [{ id: "workspace-summary", header: "Insert above the settings form", lines: summaryLines(candidate), decision }] }]}
      onDecide={({ decision: next }) => onDecide(next)}
    />
  </Stack>
}

export function WorkspaceSummaryRequest() {
  const { state, store } = useSettings()
  const assistant = useAssistant()
  const preview = useRef<HTMLDivElement>(null)
  return <Stack gap="md">
    <div ref={preview} tabIndex={-1}>
      <SummaryDecision candidate={buildSummary(state.saved)} decision={state.summary} onDecide={store.decideSummary} />
    </div>
    <Button label="Preview proposed card" onPress={() => {
      preview.current?.scrollIntoView({ block: "start" })
      preview.current?.focus({ preventScroll: true })
    }} />
    <Button label="View settings" onPress={() => {
      // React Aria restores the mobile sheet's trigger. The docked panel has no focus scope.
      const sheet = document.querySelector('[data-dna="AppShellAssistantSheet"]')
      location.hash = "#/settings"
      assistant?.setOpen(false)
      if (!sheet) requestAnimationFrame(() => document.querySelector<HTMLElement>('form[aria-label="Workspace settings"]')?.focus())
    }} />
  </Stack>
}
