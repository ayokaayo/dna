/** One release: its notes and the pull requests in it. */
import { Badge, Button, EmptyState, Markdown, PageHeader, Table, useAssistant } from "@dna/web"
import { STATUS_BADGE, type ChangeKind } from "../fixtures.ts"
import { href, type Route } from "../router.ts"
import { useStore } from "../store.tsx"

const KIND: Record<ChangeKind, { label: string; tone: "accent" | "info" | "neutral" }> = {
  feature: { label: "Feature", tone: "accent" },
  fix: { label: "Fix", tone: "info" },
  chore: { label: "Chore", tone: "neutral" },
}

export function ReleaseDetail({ id, navigate }: { id: string; navigate: (route: Route) => void }) {
  const { state } = useStore()
  const assistant = useAssistant()
  const release = state.releases.find((r) => r.id === id)
  if (!release)
    return (
      <EmptyState
        title="No such release"
        description={`There's no release ${id}. It may have been a draft that was started over.`}
        icon="search"
        actions={<Button label="All releases" onPress={() => navigate({ name: "releases" })} />}
      />
    )
  const inFlight = release.status === "draft" || release.status === "publishing"
  return (
    <PageHeader
      key={release.id}
      back={{ label: "Releases", href: href({ name: "releases" }) }}
      eyebrow="Release"
      title={`Meridian ${release.version}`}
      description={`${release.date} · by ${release.author}`}
      meta={<Badge {...STATUS_BADGE[release.status]} />}
      actions={<Button label={inFlight ? "Continue in assistant" : "Ask about this release"} variant={inFlight ? "primary" : "secondary"} iconStart="chat" onPress={() => assistant?.setOpen(true)} />}
      sections={[
        { id: "notes", label: "Notes" },
        { id: "changes", label: "Changes", count: release.changes.length },
      ]}
    >
      {release.notes ? <Markdown text={release.notes} /> : <EmptyState title="No notes yet" description="The assistant writes them when the release is drafted." icon="file" />}
      <Table
        label={`Changes in ${release.version}`}
        columns={[
          { id: "number", header: "PR", kind: "number" },
          { id: "title", header: "Change", isRowHeader: true, width: "fill" },
          { id: "kind", header: "Kind", kind: "badge" },
          { id: "author", header: "By", isSecondary: true },
        ]}
        rows={release.changes.map((c) => ({ id: c.id, cells: { number: c.number, title: c.title, kind: KIND[c.kind], author: c.author } }))}
      />
    </PageHeader>
  )
}
