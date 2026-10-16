import { AssistantPanel, Button, Conversation, Message, PromptInput, Stack, Suggestions, Tabs, Text } from "@dna/web"
import type { Studio } from "./useWorkspace.ts"
import { Parameters } from "./Parameters.tsx"
import { exportWorkspace } from "./files.ts"

export function Assistant({ studio: s, onConnection }: { studio: Studio; onConnection: () => void }) {
  return <AssistantPanel title="DNA assistant" actions={<>
    <Button label="Assistant connection" iconStart="info" hideLabel variant="tertiary" onPress={onConnection} />
    <Button label="New conversation" iconStart="plus" hideLabel variant="tertiary" onPress={s.newChat} />
  </>}>
    <Tabs keepMounted label="Workspace tools" tabs={[{ id: "assistant", label: "Assistant", icon: "chat" }, { id: "parameters", label: "Parameters", icon: "sliders" }]}><Conversation label="DNA conversation" emptyTitle="Make it your own."
      emptyDescription={s.connection.available ? "Ask about a component, shape a theme or build a screen. Every change starts as a preview." : "Explore the library and canvas. Open Connection to see how to enable the assistant."}
      suggestions={<Suggestions layout="stack" items={[
        { id: "explain", label: "What makes DNA agent-native?" },
        { id: "theme", label: "Try a warm, editorial theme", prompt: "Propose a warm editorial theme using supported fonts and theme parameters. Keep the current screen." },
        { id: "screen", label: "Build a project overview", prompt: "Propose a project overview screen for kaayo using DNA components, meaningful UI content, and the current theme." },
      ]} onSelect={({ prompt }) => { void s.send(prompt) }} />}
      composer={<PromptInput label="Ask DNA" placeholder={s.component ? `Ask about ${s.component} or this canvas…` : "Ask about DNA or change this canvas…"}
        isStreaming={s.busy} onSubmit={text => { void s.send(text) }} onStop={s.cancel}
        hint={s.connection.available ? "Preview → apply → undo. Changes stay in this workspace." : "Assistant unavailable · Canvas and local commands work."}
        tools={<>
          <Button label="Run checks" iconStart="list-checks" hideLabel variant="tertiary" size="sm" onPress={s.audit} />
          <Button label="Undo change" iconStart="arrow-left" hideLabel variant="tertiary" size="sm" isDisabled={!s.session.pending && !s.session.history.length} onPress={s.undoChange} />
          <Button label="Export workspace" iconStart="download" hideLabel variant="tertiary" size="sm" onPress={() => exportWorkspace(s.session.applied)} />
        </>} />}>
      {s.turns.map(turn => <Message key={turn.id} role={turn.role} text={turn.text} actions={turn.retry ? ["copy", "retry"] : turn.role === "system" ? [] : ["copy"]} onRetry={() => { if (turn.retry) void s.send(turn.retry) }} />)}
      {s.session.pending && <Message role="assistant" author="Preview ready" text={s.session.pending.title} actions={[]}>
        <Text style="body.sm" color="muted">Review the canvas, then apply or discard.</Text>
        <Stack direction="row" gap="xs" wrap>
          <Button label="View preview" size="sm" onPress={() => s.go("canvas")} />
          <Button label="Discard" size="sm" onPress={s.discardChange} />
          <Button label="Apply" isDisabled={Boolean(s.draftIssue)} size="sm" variant="primary" onPress={s.applyChange} />
        </Stack>
      </Message>}
      {s.busy && <Message role="assistant" status="streaming" activity="Working with DNA contracts…" actions={[]} />}
    </Conversation>
    <Parameters studio={s} /></Tabs>
  </AssistantPanel>
}
