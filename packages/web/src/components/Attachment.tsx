import { AttachmentContract, type InputPropsOf } from "@dna/contracts"
import { useId } from "react"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { Button } from "./Button.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"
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
      className={`relative inline-flex items-start gap-xs min-w-none max-w-full ps-sm pe-2xs py-2xs stroke rounded-md overflow-hidden ${p.status === "error" ? "border-border-danger" : "border-border-default"}`}
      data-dna="Attachment"
      data-status={p.status}
    >
      <EnclosedContext value>
        {/* The icon sits on the name's line, not between the name and its size. */}
        <span aria-hidden className="flex items-center h-[1lh] shrink-0 font-text text-label-md">
          {p.status === "uploading" ? (
            <SpinnerGlyph className="size-icon-md text-fg-muted" />
          ) : (
            <LineIcons>
              <Glyph className={`size-icon-md ${p.status === "error" ? "text-fg-danger" : "text-fg-muted"}`} size="1em" />
            </LineIcons>
          )}
        </span>
        <span className="flex flex-col min-w-none">
          <span id={id} className="font-text text-label-md truncate">{p.name}</span>
          {meta && <span className={`font-text text-label-sm truncate ${p.status === "error" ? "text-fg-danger" : "text-fg-muted"}`}>{meta}</span>}
        </span>
        {p.removable ? (
          <span className="flex self-center">
            <LineIcons>
              <Button label={`Remove ${p.name}`} iconStart="x" hideLabel variant="tertiary" size="sm" onPress={() => props.onRemove?.()} />
            </LineIcons>
          </span>
        ) : (
          <span className="w-2xs shrink-0" />
        )}
        {p.status === "uploading" && p.progress !== undefined && (
          <span aria-hidden className="absolute inset-x-none bottom-none h-3xs bg-bg-neutral">
            <span className="block h-full bg-fg-default" style={{ width: `${p.progress}%` }} />
          </span>
        )}
      </EnclosedContext>
    </div>
  )
}
