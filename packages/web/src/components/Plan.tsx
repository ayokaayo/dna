import { PlanContract, type InputPropsOf } from "@dna/contracts"
import { useId } from "react"
import { StateMark, STATE_WORDS } from "../lib/agent.tsx"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { textStyle } from "../lib/text.ts"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"

export type PlanProps = InputPropsOf<typeof PlanContract> & { onRun?: () => void; onEdit?: () => void }

/**
 * Steps an agent will take or is taking, in a box: the title and how many are done, then an ordered list with a
 * mark per step. Done steps go quiet; the running one stays strong. A draft ends with Edit and Run.
 */
export function Plan(props: PlanProps) {
  const p = parseProps(PlanContract, props)
  const id = useId()
  const done = p.steps.filter((s) => s.status === "done").length
  const Glyph = ICONS["list-checks"]
  return (
    <div role="group" aria-labelledby={id} {...(!p.isDraft && { "aria-describedby": `${id}-count` })} className="flex flex-col gap-sm min-w-none p-md bg-bg-surface stroke border-border-default rounded-md text-fg-default" data-dna="Plan">
      <EnclosedContext value>
        <div className="flex items-center gap-sm">
          <Glyph aria-hidden className="size-icon-md shrink-0 text-fg-muted" size="1em" />
          <p id={id} className={`${textStyle["heading.sm"]} flex-1 min-w-none`}>
            {p.title}
          </p>
          {!p.isDraft && (
            <span id={`${id}-count`} className="font-text text-label-sm text-fg-muted tabular-nums shrink-0">
              {`${done} of ${p.steps.length} done`}
            </span>
          )}
        </div>
        <ol className="flex flex-col gap-xs m-none p-none list-none">
          {p.steps.map((s) => (
            <li key={s.id} className="flex items-start gap-sm min-w-none" data-status={s.status}>
              <span className="flex items-center h-[1lh] font-text text-body-md shrink-0">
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
            <Button label="Edit" iconStart="pencil" onPress={() => props.onEdit?.()} />
            <Button label={p.runLabel} iconStart="play" variant="primary" onPress={() => props.onRun?.()} />
          </div>
        )}
      </EnclosedContext>
    </div>
  )
}
