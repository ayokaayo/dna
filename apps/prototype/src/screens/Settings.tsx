import { Banner, Button, Dialog, PageHeader, RadioGroup, Section, Stack, Text, TextField, renderSpec, useAssistant } from "@dna/web"
import { useEffect, useRef, useState } from "react"
import { useSettings } from "../settings-store.tsx"
import { buildSummary, summaryRegion } from "../settings-summary.ts"
import { useStore } from "../store.tsx"

export function Settings() {
  const { state, store } = useSettings()
  const { proposeSummary } = useStore()
  const assistant = useAssistant()
  const [testControlsOpen, setTestControlsOpen] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const pending = state.status === "pending"
  const dirty = JSON.stringify(state.draft) !== JSON.stringify(state.saved)
  const demo = new URLSearchParams(location.search).get("demo") === "1"
  useEffect(() => {
    if (state.status !== "error") return
    const name = Object.keys(state.errors)[0]
    const target = name ? form.current?.elements.namedItem(name) : null
    if (target instanceof HTMLElement) target.focus()
  }, [state.status, state.errors])
  const fieldMessage = (field: "name" | "slug") => state.errors[field] ? { message: { tone: "error" as const, text: state.errors[field] } } : {}
  return <Stack gap="lg" maxWidth="md">
    <PageHeader title="Workspace settings" description="Try editing and saving your settings. Then ask for a summary, review the change and accept it to see a new card appear here."
      actions={<>
        <Button label="Ask for a summary" onPress={() => { proposeSummary(); assistant?.setOpen(true) }} />
        {demo && <Button label="Test controls" variant="tertiary" isDisabled={pending} onPress={() => setTestControlsOpen(true)} />}
      </>} />
    {/* Stable keyed siblings: inserting the summary never remounts uncontrolled fields. */}
    <div key="summary" hidden={state.summary !== "accepted"} data-workspace-summary>{renderSpec(summaryRegion(buildSummary(state.saved), state.summary).spec.root)}</div>
    <form key="form" ref={form} noValidate tabIndex={-1} aria-label="Workspace settings" onSubmit={(event) => { event.preventDefault(); void store.save() }}>
      <Stack gap="lg">
        <Stack key={state.revision} gap="lg">
          <Section title="Workspace profile">
            <Stack gap="md">
              <TextField label="Workspace name" name="name" defaultValue={state.draft.name} isRequired isReadOnly={pending}
                description="The name your team sees. Up to 80 characters." {...fieldMessage("name")} onChange={(value) => store.edit("name", value)} />
              <TextField label="Workspace URL" name="slug" defaultValue={state.draft.slug} isRequired isReadOnly={pending}
                description="kaayo.example/your-workspace · lowercase letters, numbers and hyphens." {...fieldMessage("slug")} onChange={(value) => store.edit("slug", value)} />
            </Stack>
          </Section>
          <Section title="Workspace access">
            <RadioGroup label="Who can access new projects?" name="access" defaultValue={state.draft.access} isDisabled={pending}
              options={[{ value: "invite", label: "Invite only", description: "Only people invited to a project can access it." }, { value: "workspace", label: "Anyone in the workspace", description: "All workspace members can access new projects." }]}
              onChange={(value) => { if (value === "invite" || value === "workspace") store.edit("access", value) }} />
          </Section>
        </Stack>
        {state.failure === "network" && <Banner tone="danger" title="Couldn't save your changes" description="The demo connection failed. Your edits are still here. Try saving again." />}
        <div role="status" aria-live="polite">
          <Text color="muted" style="body.sm">{pending ? "Saving changes…" : state.status === "success" ? "Workspace saved for this session." : dirty ? "You have unsaved changes." : "All changes saved for this session."}</Text>
        </div>
        <Stack direction="row" gap="sm" wrap>
          <Button label={pending ? "Saving changes" : state.failure === "network" ? "Retry save" : "Save changes"} variant="primary" type="submit" isPending={pending} />
          <Button label="Discard changes" isDisabled={pending || !dirty} onPress={() => { store.discard(); requestAnimationFrame(() => { const input = form.current?.elements.namedItem("name"); if (input instanceof HTMLElement) input.focus() }) }} />
        </Stack>
      </Stack>
    </form>
    <Text style="body.sm" color="muted">Demo workspace · changes last until you reload.</Text>
    {demo && <Dialog title="Test controls" description="Simulate save outcomes in this demo workspace." size="sm" isOpen={testControlsOpen} onClose={() => setTestControlsOpen(false)} actions={<Button label="Done" />} >
      <Stack gap="sm">
        <Text style="body.sm" color="muted">Use taken, admin or support as the URL to test a rejection.</Text>
        <Text style="body.sm" color="muted">Simulated saves: {state.attempts}</Text>
        <Button label={state.failNext ? "Next save will fail once" : "Fail next save"} isDisabled={pending || state.failNext} onPress={store.failNextSave} />
      </Stack>
    </Dialog>}
  </Stack>
}
