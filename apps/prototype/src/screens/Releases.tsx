/** Every release, newest first, with what's live and what's waiting on the person. */
import { Button, Card, Counter, Grid, Metric, PageHeader, Stack, Table, useAssistant } from "@dna/web"
import { NEXT_VERSION, STATUS_BADGE, UNRELEASED } from "../fixtures.ts"
import type { Route } from "../router.ts"
import { useStore } from "../store.tsx"

/** What the release in flight is waiting on, when it's the person. */
const WAITING: Partial<Record<string, { title: string; description: string; action: string }>> = {
  plan: { title: `${NEXT_VERSION} is ready to start`, description: "The assistant has a plan for the release and is waiting for you to start it.", action: "Review the plan" },
  review: { title: `${NEXT_VERSION} needs your review`, description: "Three changes to the version, the changelog and the status page.", action: "Review changes" },
  approval: { title: `${NEXT_VERSION} is waiting for approval`, description: "Publishing goes to every customer at once, so the assistant asks first.", action: "Review and publish" },
}

export function Releases({ navigate }: { navigate: (route: Route) => void }) {
  const { state, draft } = useStore()
  const assistant = useAssistant()
  const live = state.releases.find((r) => r.status === "live")
  const shipped = state.phase === "live"
  const idle = state.phase === "idle" || state.phase === "declined"
  const waiting = WAITING[state.phase]
  const open = () => assistant?.setOpen(true)
  return (
    <Stack gap="lg">
      <PageHeader
        title="Releases"
        description="What Meridian's customers have, and what ships next."
        meta={<Counter value={state.releases.length} label="releases" />}
        actions={
          idle ? (
            <Button
              label="Draft release"
              variant="primary"
              iconStart="sparkle"
              onPress={() => {
                open()
                draft()
              }}
            />
          ) : (
            <Button label="Open assistant" iconStart="chat" onPress={open} />
          )
        }
      />
      {/* No Banner in DNA yet: a Card stands in for "this needs you" (SPEC-GAPS.md). */}
      {waiting && (
        <Card title={waiting.title} description={waiting.description} actions={<Button label={waiting.action} variant="primary" onPress={open} />} />
      )}
      <Grid columns={4} compactColumns={2}>
        <Metric label="Live version" value={live?.version ?? "None"} />
        <Metric label="Waiting to ship" value={shipped ? "0 changes" : `${UNRELEASED.length} changes`} />
        <Metric label="Last release" value={live?.date ?? "Never"} />
        <Metric
          label="Error rate"
          value={shipped ? "0.12%" : "0.14%"}
          {...(shipped ? { change: { label: "−0.02 since 2.5.0", direction: "down" as const, sentiment: "positive" as const } } : {})}
        />
      </Grid>
      <Table
        label="Releases"
        columns={[
          { id: "version", header: "Version", isRowHeader: true, width: "fill" },
          { id: "status", header: "Status", kind: "badge" },
          { id: "date", header: "Date" },
          { id: "author", header: "By" },
          { id: "changes", header: "Changes", kind: "number" },
        ]}
        rows={state.releases.map((r) => ({
          id: r.id,
          cells: { version: `Meridian ${r.version}`, status: STATUS_BADGE[r.status], date: r.date, author: r.author, changes: r.changes.length },
        }))}
        onRowAction={(id) => navigate({ name: "release", id })}
      />
    </Stack>
  )
}
