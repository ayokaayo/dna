import { AttachmentContract, type InputPropsOf } from "@dna/contracts"
import { useId } from "react"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"
import { SpinnerGlyph } from "./Spinner.tsx"

export type AttachmentProps = InputPropsOf<typeof AttachmentContract> & { onRemove?: () => void }

export const KIND_ICON = { file: "file", image: "image", code: "code", data: "database" } as const

/** A file in a small box: its kind's icon (a spinner while uploading), name, then size, progress or error, and Remove. */
export function Attachment(props: AttachmentProps) {
  const p = parseProps(AttachmentContract, props)
  const id = useId()
  const Glyph = ICONS[KIND_ICON[p.kind]]
  const meta =
    p.status === "uploading" ? `Uploading${p.progress !== undefined ? `, ${Math.round(p.progress)}%` : ""}` : p.status === "error" ? (p.error ?? "Upload failed") : p.size
  return (
    <div
      role="group"
      aria-labelledby={id}
      className={`relative inline-flex items-center gap-xs min-w-none max-w-full ps-sm pe-2xs py-2xs bg-bg-surface stroke rounded-md overflow-hidden ${p.status === "error" ? "border-border-danger" : "border-border-default"}`}
      data-dna="Attachment"
      data-status={p.status}
    >
      <EnclosedContext value>
        {p.status === "uploading" ? <SpinnerGlyph className="size-icon-md text-fg-muted" /> : <Glyph aria-hidden className={`size-icon-md shrink-0 ${p.status === "error" ? "text-fg-danger" : "text-fg-muted"}`} size="1em" />}
        <span className="flex flex-col min-w-none">
          <span id={id} className="font-text text-label-md truncate">{p.name}</span>
          {meta && <span className={`font-text text-label-sm truncate ${p.status === "error" ? "text-fg-danger" : "text-fg-muted"}`}>{meta}</span>}
        </span>
        {p.removable ? <Button label={`Remove ${p.name}`} iconStart="x" hideLabel variant="tertiary" size="sm" onPress={() => props.onRemove?.()} /> : <span className="w-2xs shrink-0" />}
        {p.status === "uploading" && p.progress !== undefined && (
          <span aria-hidden className="absolute inset-x-none bottom-none h-3xs bg-bg-neutral">
            <span className="block h-full bg-fg-default" style={{ width: `${p.progress}%` }} />
          </span>
        )}
      </EnclosedContext>
    </div>
  )
}
