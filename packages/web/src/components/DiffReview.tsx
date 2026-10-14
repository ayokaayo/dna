import { DiffReviewContract, type DiffLineKind, type InputPropsOf } from "@dna/contracts"
import { useId, useState } from "react"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { IconAction, IconActions, RequestHead, requestBox } from "../lib/agent.tsx"
import { Button } from "./Button.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"

type Decision = "pending" | "accepted" | "rejected"

export type DiffReviewProps = InputPropsOf<typeof DiffReviewContract> & {
  /** A change was accepted or rejected, or its decision undone. */
  onDecide?: (choice: { hunkId: string; decision: Decision }) => void
}

/** How each line is drawn and spoken: its fill, its sign and the word a screen reader hears. */
const LINE: Record<DiffLineKind, { row: string; sign: string; word: string | null }> = {
  context: { row: "", sign: " ", word: null },
  add: { row: "bg-bg-success-subtle", sign: "+", word: "Added" },
  remove: { row: "bg-bg-danger-subtle", sign: "−", word: "Removed" },
}

const DONE = {
  accepted: { word: "Accepted", icon: "check-circle", text: "text-fg-success" },
  rejected: { word: "Rejected", icon: "x-circle", text: "text-fg-muted" },
} as const

/**
 * An agent's proposed edits, file by file. Each change is a block of lines on the sunken fill, added lines on the
 * success tint and removed ones on the danger tint, each with its sign. Its bar holds Reject and Accept as quiet
 * icon actions, which give way to the decision and Undo. Accept all and Reject all decide whatever is still open. The box is the light request
 * box every agent request shares.
 */
export function DiffReview(props: DiffReviewProps) {
  const p = parseProps(DiffReviewContract, props)
  const id = useId()
  const hunks = p.files.flatMap((f) => f.hunks.map((h) => ({ ...h, path: f.path })))
  const [decisions, setDecisions] = useState<Record<string, Decision>>(() => Object.fromEntries(hunks.map((h) => [h.id, h.decision])))
  // Decisions passed in win when they change, so the app (or an agent) can set them, not only where they start.
  const given = hunks.map((h) => `${h.id}:${h.decision}`).join(" ")
  const [seen, setSeen] = useState(given)
  if (seen !== given) {
    setSeen(given)
    setDecisions(Object.fromEntries(hunks.map((h) => [h.id, h.decision])))
  }
  const decide = (hunkId: string, decision: Decision) => {
    setDecisions((d) => ({ ...d, [hunkId]: decision }))
    props.onDecide?.({ hunkId, decision })
  }
  const open = hunks.filter((h) => decisions[h.id] === "pending")
  const accepted = hunks.filter((h) => decisions[h.id] === "accepted").length
  const rejected = hunks.filter((h) => decisions[h.id] === "rejected").length
  const count = (kind: DiffLineKind) => hunks.reduce((n, h) => n + h.lines.filter((l) => l.kind === kind).length, 0)
  return (
    <div role="group" aria-labelledby={id} className={requestBox} data-dna="DiffReview" data-open={open.length}>
      <EnclosedContext value>
        <RequestHead
          id={id}
          icon="code"
          title={p.title}
          description={p.description}
          end={<Counts added={count("add")} removed={count("remove")} />}
        />
        {p.files.map((file) => (
          <div key={file.path} className="flex flex-col gap-md min-w-none">
            <p className="flex items-center gap-xs min-w-none font-code text-label-sm text-fg-muted">
              <LineIcons>
                <FileGlyph />
              </LineIcons>
              <span className="truncate min-w-none">{file.path}</span>
            </p>
            {file.hunks.map((h) => {
              const n = hunks.findIndex((x) => x.id === h.id) + 1
              const decision = decisions[h.id] ?? "pending"
              return (
                <Hunk
                  key={h.id}
                  label={`Change ${n} of ${hunks.length}, in ${file.path}`}
                  header={h.header}
                  lines={h.lines}
                  decision={decision}
                  acceptLabel={p.acceptLabel}
                  rejectLabel={p.rejectLabel}
                  locked={p.isLocked}
                  onDecide={(d) => decide(h.id, d)}
                />
              )
            })}
          </div>
        ))}
        {open.length > 1 && !p.isLocked ? (
          <div className="flex flex-wrap items-center justify-end gap-xs">
            <Button label={`${p.rejectLabel} all`} size="sm" onPress={() => open.forEach((h) => decide(h.id, "rejected"))} />
            <Button label={`${p.acceptLabel} all`} size="sm" variant="primary" onPress={() => open.forEach((h) => decide(h.id, "accepted"))} />
          </div>
        ) : (
          (open.length === 0 || p.isLocked) && (
            <p role="status" className="font-text text-label-md text-fg-muted">
              {[accepted && `${accepted} accepted`, rejected && `${rejected} rejected`, open.length && `${open.length} not decided`].filter(Boolean).join(", ")}
            </p>
          )
        )}
      </EnclosedContext>
    </div>
  )
}

function FileGlyph() {
  const Glyph = ICONS.file
  return <Glyph aria-hidden className="size-icon-sm shrink-0" size="1em" />
}

/** Lines added and removed, as +12 −3: the signs and colours, and words for screen readers. */
function Counts({ added, removed }: { added: number; removed: number }) {
  return (
    <span className="flex items-center gap-xs font-code text-label-sm tabular-nums">
      <span className="text-fg-success">
        <span aria-hidden>+{added}</span>
        <span className="sr-only">{`${added} added`}</span>
      </span>
      <span className="text-fg-danger">
        <span aria-hidden>−{removed}</span>
        <span className="sr-only">{`${removed} removed`}</span>
      </span>
    </span>
  )
}

function Hunk({ label, header, lines, decision, acceptLabel, rejectLabel, locked, onDecide }: {
  label: string
  header: string | undefined
  lines: { kind: DiffLineKind; text: string }[]
  decision: Decision
  acceptLabel: string
  rejectLabel: string
  locked: boolean
  onDecide: (d: Decision) => void
}) {
  const done = decision === "pending" ? null : DONE[decision]
  const Done = done ? ICONS[done.icon] : null
  return (
    <div role="group" aria-label={label} className="flex flex-col min-w-none bg-bg-sunken stroke border-border-default rounded-md overflow-hidden" data-decision={decision}>
      {/* The change's bar: where it sits, then its decision or the two quiet actions that make it. */}
      <div className="flex items-center gap-sm min-h-control-sm ps-md pe-sm pt-3xs">
        <span className="flex-1 min-w-none font-code text-label-sm text-fg-muted truncate">{header}</span>
        {done && Done ? (
          <span className="flex items-center gap-2xs">
            <span role="status" className={`flex items-center gap-2xs font-text text-label-md ${done.text}`}>
              <LineIcons>
                <Done aria-hidden className="size-icon-sm shrink-0" size="1em" />
              </LineIcons>
              {done.word}
            </span>
            {!locked && <Button label="Undo" size="sm" variant="tertiary" onPress={() => onDecide("pending")} />}
          </span>
        ) : (
          !locked && (
          <IconActions label="Decide this change" align="end">
            <IconAction label={rejectLabel} icon="x" onPress={() => onDecide("rejected")} />
            <IconAction label={acceptLabel} icon="check" onPress={() => onDecide("accepted")} />
          </IconActions>
          )
        )}
      </div>
      {/* Scrolling code must be reachable from the keyboard to be scrolled. */}
      <pre tabIndex={0} className="code-scroll m-none overflow-x-auto pb-2xs">
        <code className="flex flex-col min-w-max font-code text-code-md">
          {lines.map((l, i) => {
            const look = LINE[l.kind]
            // A rejected change drops its tints and goes quiet, so what stays reads as the file.
            return (
              <span key={i} className={`flex ${decision === "rejected" ? "text-fg-subtle" : look.row}`}>
                <span aria-hidden className="shrink-0 w-[3ch] text-center select-none text-fg-muted">{look.sign}</span>
                {look.word && <span className="sr-only">{`${look.word}: `}</span>}
                <span className="pe-md whitespace-pre">{l.text || " "}</span>
              </span>
            )
          })}
        </code>
      </pre>
    </div>
  )
}
