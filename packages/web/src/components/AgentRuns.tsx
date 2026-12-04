import { AgentRunsContract, type InputPropsOf } from "@dna/contracts"
import { useId } from "react"
import { Button as AriaButton } from "react-aria-components"
import { StateMark, STATE_WORDS, type WorkState } from "../lib/agent.tsx"
import { parseProps } from "../lib/contract.ts"
import { textStyle } from "../lib/text.ts"
import { Button, button } from "./Button.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"

export type AgentRunsProps = InputPropsOf<typeof AgentRunsContract> & {
  onOpen?: (id: string) => void
  onStop?: (id: string) => void
}
type Run = AgentRunsProps["runs"][number]

const GROUPS = [
  { key: "waiting", label: "Needs you", has: (r: Run) => r.status === "waiting" },
  { key: "running", label: "Running", has: (r: Run) => r.status === "running" },
  { key: "finished", label: "Finished", has: (r: Run) => r.status === "done" || r.status === "failed" || r.status === "stopped" },
] as const

const STATE: Record<Exclude<Run["status"], "waiting">, WorkState> = { running: "running", done: "done", failed: "failed", stopped: "skipped" }
const WORDS: Record<Run["status"], string> = { waiting: "Needs you", running: STATE_WORDS.running, done: STATE_WORDS.done, failed: STATE_WORDS.failed, stopped: "Stopped" }

/** A run waiting on the person: a raised hand in the warning colour, so it stands out from work in progress. */
function WaitingMark() {
  const Hand = ICONS.hand
  return (
    <LineIcons>
      <Hand aria-hidden className="size-icon-sm shrink-0 text-fg-warning" size="1em" />
    </LineIcons>
  )
}

/** Stop, in words: a stop glyph alone reads as a checkbox in a list. Named with the run for screen readers. */
function StopButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <AriaButton aria-label={`Stop ${title}`} className={button({ variant: "tertiary", size: "sm" })} onPress={onPress}>
      Stop
    </AriaButton>
  )
}

function RunRow({ run, props, reviewLabel }: { run: Run; props: AgentRunsProps; reviewLabel: string }) {
  const progress = run.progress && `${Math.min(run.progress.done, run.progress.total)} of ${run.progress.total}`
  return (
    <li className="agent-run grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-sm py-xs" data-status={run.status}>
      <span className={`flex items-center h-[1lh] shrink-0 ${textStyle["label.md"]}`}>
        {run.status === "waiting" ? <WaitingMark /> : <StateMark state={STATE[run.status]} />}
      </span>
      <div className="flex flex-col gap-3xs min-w-none">
        <AriaButton
          className="self-start max-w-full text-start font-text text-label-md text-fg-default rounded-sm cursor-default hover:underline"
          onPress={() => props.onOpen?.(run.id)}
        >
          <span className="sr-only">{`${WORDS[run.status]}:`}</span> {run.title}
        </AriaButton>
        {(run.detail || progress) && (
          <p className={`font-text text-body-sm ${run.status === "failed" ? "text-fg-danger" : "text-fg-muted"}`}>
            {run.detail}
            {run.detail && progress && " · "}
            {progress && <span className="tabular-nums whitespace-nowrap">{progress}</span>}
          </p>
        )}
      </div>
      <div className="agent-run-end flex items-center gap-xs min-h-control-sm -mt-2xs">
        {run.updated && <span className="font-text text-label-sm text-fg-subtle tabular-nums whitespace-nowrap">{run.updated}</span>}
        {run.status === "waiting" && <Button label={reviewLabel} variant="secondary" size="sm" onPress={() => props.onOpen?.(run.id)} />}
        {run.status === "running" && <StopButton title={run.title} onPress={() => props.onStop?.(run.id)} />}
      </div>
    </li>
  )
}

/**
 * Background agents as an inbox: who needs the person first (with Review), then what is running (with Stop),
 * then what finished. Each run's title opens it. Empty groups are left out.
 */
export function AgentRuns(props: AgentRunsProps) {
  const p = parseProps(AgentRunsContract, props)
  const titleId = useId()
  const groups = GROUPS.map((g) => ({ ...g, runs: p.runs.filter(g.has) })).filter((g) => g.runs.length > 0)
  return (
    <section aria-labelledby={titleId} className="agent-runs flex flex-col gap-md min-w-none text-fg-default" data-dna="AgentRuns">
      <h2 id={titleId} className={textStyle["heading.sm"]}>{p.title}</h2>
      {groups.length === 0 ? (
        <p className="font-text text-body-sm text-fg-muted">{p.emptyTitle}</p>
      ) : (
        groups.map((g) => (
          <div key={g.key} className="flex flex-col min-w-none">
            <h3 id={`${titleId}-${g.key}`} className="font-text text-label-sm text-fg-muted">
              {g.label} · <span className="tabular-nums">{g.runs.length}</span>
            </h3>
            <ul aria-labelledby={`${titleId}-${g.key}`} className="flex flex-col">
              {g.runs.map((r) => (
                <RunRow key={r.id} run={r} props={props} reviewLabel={p.reviewLabel} />
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  )
}
