/** The agents inbox: what's running, what's waiting on the person, what finished. */
import { AgentRuns, PageHeader, Stack, useAssistant } from "@dna/web"
import type { Route } from "../router.ts"
import { RUN_ID } from "../state.ts"
import { useStore } from "../store.tsx"

export function Agents({ navigate }: { navigate: (route: Route) => void }) {
  const { state, stop } = useStore()
  const assistant = useAssistant()
  return (
    <Stack gap="lg">
      <PageHeader title="Agents" description="What your agents are doing, and what they're waiting on you for." />
      <AgentRuns
        title="Runs"
        emptyTitle="No agents have run yet"
        runs={state.runs.map(({ release: _release, ...run }) => run)}
        onOpen={(id) => {
          // The live run is the conversation; a past one is best read from its release.
          if (id === RUN_ID) assistant?.setOpen(true)
          else {
            const release = state.runs.find((r) => r.id === id)?.release
            if (release) navigate({ name: "release", id: release })
          }
        }}
        onStop={(id) => id === RUN_ID && stop()}
      />
    </Stack>
  )
}
