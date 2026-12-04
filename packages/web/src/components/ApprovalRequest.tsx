import { ApprovalRequestContract, type InputPropsOf } from "@dna/contracts"
import { useId, useState, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { RequestHead, requestBox } from "../lib/agent.tsx"
import { Badge } from "./Badge.tsx"
import { Button } from "./Button.tsx"
import { Checkbox } from "./Checkbox.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"

export type ApprovalRequestProps = InputPropsOf<typeof ApprovalRequestContract> & {
  /** A preview of what will happen: the command, the message, the rows. */
  children?: ReactNode
  onApprove?: (choice: { remember: boolean }) => void
  onDeny?: () => void
}

export const RISK = {
  low: { word: "Low risk", tone: "info", icon: "shield", text: "text-fg-info" },
  medium: { word: "Medium risk", tone: "warning", icon: "hand", text: "text-fg-warning" },
  high: { word: "High risk", tone: "danger", icon: "alert-triangle", text: "text-fg-danger" },
} as const

const OUTCOME = {
  approved: { word: "Approved", icon: "check-circle", text: "text-fg-success" },
  denied: { word: "Denied", icon: "x-circle", text: "text-fg-danger" },
  expired: { word: "Expired", icon: "clock", text: "text-fg-muted" },
} as const

/**
 * An agent asks before it acts. A box with the action, its risk in words and colour (the icon, a badge, and a
 * danger button when high; the box itself stays light), the facts and a preview, then Deny and Approve. Once
 * decided, the buttons give way to the outcome.
 */
export function ApprovalRequest(props: ApprovalRequestProps) {
  const p = parseProps(ApprovalRequestContract, props)
  const id = useId()
  const [decided, setDecided] = useState<"approved" | "denied" | null>(null)
  const [remember, setRemember] = useState(false)
  // A decision passed in wins over one made here, so the app can set the outcome (expired, or decided elsewhere).
  const status = p.status !== "pending" ? p.status : (decided ?? "pending")
  const risk = RISK[p.risk]
  const outcome = status === "pending" ? null : OUTCOME[status]
  const Done = outcome ? ICONS[outcome.icon] : null
  return (
    <div role="group" aria-labelledby={id} className={requestBox} data-dna="ApprovalRequest" data-status={status}>
      <EnclosedContext value>
        <RequestHead
          id={id}
          icon={risk.icon}
          iconClass={risk.text}
          title={p.title}
          description={p.description}
          end={<Badge label={risk.word} tone={risk.tone} />}
        />
        {p.details && p.details.length > 0 && (
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-2xs m-none font-text text-body-sm">
            {p.details.map((d) => (
              <div key={d.label} className="contents">
                <dt className="pe-md text-fg-muted">{d.label}</dt>
                <dd className="m-none break-words">{d.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {props.children && <div className="flex flex-col gap-sm min-w-none">{props.children}</div>}
        {outcome && Done ? (
          <p role="status" className={`flex items-center gap-xs font-text text-label-md ${outcome.text}`}>
            <LineIcons>
              <Done aria-hidden className="size-icon-sm shrink-0" size="1em" />
            </LineIcons>
            {p.decidedBy ? `${outcome.word} by ${p.decidedBy}` : outcome.word}
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-sm">
            {p.allowRemember ? <Checkbox label="Don't ask again for this tool" onChange={setRemember} /> : <span />}
            <div className="flex flex-wrap items-center gap-xs">
              <Button
                label={p.denyLabel}
                size="sm"
                onPress={() => {
                  setDecided("denied")
                  props.onDeny?.()
                }}
              />
              <Button
                label={p.approveLabel}
                size="sm"
                variant={p.risk === "high" ? "danger" : "primary"}
                onPress={() => {
                  setDecided("approved")
                  props.onApprove?.({ remember })
                }}
              />
            </div>
          </div>
        )}
      </EnclosedContext>
    </div>
  )
}
