import { PlanContract, type InputPropsOf } from "@dna/contracts"
import { useId } from "react"
import { RequestHead, requestBox, StateMark, STATE_WORDS } from "../lib/agent.tsx"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { Button } from "./Button.tsx"

export type PlanProps = InputPropsOf<typeof PlanContract> & { onRun?: () => void; onEdit?: () => void }

/**
 * Steps an agent will take or is taking, in a box: the title and how many are done, then an ordered list with a
 * mark per step. Done steps go quiet; the running one stays strong. A draft ends with Edit and Run.
 */
export function Plan(props: PlanProps) {
  const p = parseProps(PlanContract, props)
  const id = useId()
  const done = p.steps.filter((s) => s.status === "done").length
  return (
    <div role="group" aria-labelledby={id} {...(!p.isDraft && { "aria-describedby": `${id}-count` })} className={requestBox} data-dna="Plan">
      <EnclosedContext value>
        <RequestHead
          id={id}
          icon="list-checks"
          title={p.title}
          end={!p.isDraft && (
            <span id={`${id}-count`} className="font-text text-label-sm text-fg-muted tabular-nums">
              {`${done} of ${p.steps.length} done`}
            </span>
          )}
        />
        <ol className="flex flex-col gap-sm m-none p-none list-none">
          {p.steps.map((s) => (
            <li key={s.id} className="flex items-start gap-xs min-w-none" data-status={s.status}>
              <span className="flex items-center justify-center w-icon-md h-[1lh] font-text text-body-md shrink-0">
                <StateMark state={s.status} />
              </span>
              <span className="flex flex-col gap-3xs min-w-none">
                <span className={`font-text text-body-md ${s.status === "done" || s.status === "skipped" ? "text-fg-muted" : "text-fg-default"} ${s.status === "skipped" ? "line-through" : ""}`}>
                  <span className="sr-only">{`${STATE_WORDS[s.status]}: `}</span>
                  {s.label}
                </span>
                {s.description && <span className={`font-text text-body-sm ${s.status === "failed" ? "text-fg-danger" : "text-fg-muted"}`}>{s.description}</span>}
              </span>
            </li>
          ))}
        </ol>
        {p.isDraft && (
          <div className="flex flex-wrap items-center justify-end gap-xs">
            <Button label="Edit" size="sm" onPress={() => props.onEdit?.()} />
            <Button label={p.runLabel} iconStart="play" variant="primary" size="sm" onPress={() => props.onRun?.()} />
          </div>
        )}
      </EnclosedContext>
    </div>
  )
}
