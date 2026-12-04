/** Contextual workspace and release conversations, with the agent's requests under its turns. */
import { ApprovalRequest, AssistantPanel, Button, Conversation, DiffReview, Message, Plan, PromptInput, Reasoning, showToast, Suggestions, ToolCall } from "@dna/web"
import { WorkspaceSummaryRequest } from "./WorkspaceSummaryRequest.tsx"
import { DIFF_FILES } from "./agent.ts"
import { AGENT, ME, NEXT_VERSION, UNRELEASED } from "./fixtures.ts"
import type { Ask, Work } from "./state.ts"
import { useStore } from "./store.tsx"

const STARTERS = [
  { id: "draft", label: "Draft the 2.5 release", icon: "file" as const },
  { id: "last", label: "What shipped last week?", icon: "clock" as const },
  { id: "rollback", label: "Why was 2.3.2 rolled back?", icon: "help" as const },
]

function WorkItem({ work }: { work: Work }) {
  if (work.kind === "reasoning") return <Reasoning text={work.text} duration={work.duration} />
  return <ToolCall name={work.name} title={work.title} status={work.status} {...(work.duration ? { duration: work.duration } : {})} {...(work.output ? { output: work.output } : {})} />
}

function Request({ ask }: { ask: Ask }) {
  const { state, run, decide, approve, deny, send } = useStore()
  switch (ask.kind) {
    case "workspace-summary": return <WorkspaceSummaryRequest />
    case "plan":
      return (
        <Plan
          title={`Release ${NEXT_VERSION}`}
          steps={state.plan.steps}
          isDraft={state.plan.draft}
          runLabel="Start"
          onRun={run}
          onEdit={() => showToast({ title: "Editing a plan isn't scripted", description: "In the pilot the plan runs as proposed." })}
        />
      )
    case "diff":
      return (
        <DiffReview
          title={`Prepare ${NEXT_VERSION}`}
          description="The version, the changelog entry and a notice on the status page."
          files={DIFF_FILES}
          isLocked={state.phase !== "review"}
          onDecide={({ hunkId, decision }) => decide(hunkId, decision)}
        />
      )
    case "approval":
      return (
        <ApprovalRequest
          title={`Publish kaayo ${NEXT_VERSION} to production`}
          description="Every customer gets it at once. Rolling back takes about ten minutes."
          risk="high"
          approveLabel="Publish"
          details={[
            { label: "Target", value: "Production, 3 regions" },
            { label: "Version", value: `2.4.1 → ${NEXT_VERSION}` },
            { label: "Changes", value: `${UNRELEASED.length} pull requests` },
          ]}
          status={state.approval}
          {...(state.approval !== "pending" ? { decidedBy: ME } : {})}
          onApprove={approve}
          onDeny={deny}
        />
      )
    case "suggestions":
      return <Suggestions label="Follow-ups" items={ask.items} onSelect={(pick) => send(pick.prompt)} />
  }
}

export function Assistant({ context }: { context: "settings" | "releases" }) {
  const { state, busy, send, stop, newChat, sendWorkspace, newWorkspaceChat } = useStore()
  const workspace = context === "settings"
  const submit = workspace ? sendWorkspace : send
  const starters = workspace ? [
    { id: "summary", label: "Add a workspace summary" },
    { id: "access", label: "Explain access options" },
    { id: "save", label: "How does saving work?" },
  ] : STARTERS
  const turns = state.turns.filter((t) => (t.scope ?? "releases") === context)
  return (
    <AssistantPanel title={AGENT} actions={<Button label="New chat" hideLabel iconStart="plus" variant="tertiary" onPress={workspace ? newWorkspaceChat : newChat} />}>
      <Conversation
        label={`Chat with the ${AGENT.toLowerCase()}`}
        emptyTitle={workspace ? "Your workspace, at a glance" : "What are we shipping?"}
        emptyDescription={workspace ? "Add a summary to preview a proposed change to this page, or get help with your settings." : `${UNRELEASED.length} changes ready. Draft a release to try the plan, review and approval steps.`}
        suggestions={<Suggestions items={starters} layout="stack" onSelect={(pick) => submit(pick.prompt)} />}
        composer={<PromptInput placeholder={workspace ? "Ask about your workspace" : "Ask about releases"} hint="Scripted demo · use the suggestions to try a workflow." isStreaming={!workspace && busy} onSubmit={submit} onStop={stop} />}
      >
        {turns.map((t) =>
          t.role === "user" ? (
            <Message key={t.id} role="user" author={ME} text={t.text} time={t.time} actions={["copy"]} />
          ) : (
            <Message
              key={t.id}
              role="assistant"
              author={AGENT}
              text={t.text}
              status={t.status}
              time={t.time}
              actions={["copy", "feedback"]}
              {...(t.activity && !t.text ? { activity: t.activity } : {})}
              work={t.work.length > 0 ? t.work.map((w) => <WorkItem key={w.id} work={w} />) : undefined}
            >
              {t.ask && t.status === "complete" && <Request ask={t.ask} />}
            </Message>
          ),
        )}
      </Conversation>
    </AssistantPanel>
  )
}
