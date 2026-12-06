import { COVER_ART, DocumentCoverContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Visual } from "../lib/visual.tsx"
import { toneFill, toneText } from "../lib/tone.ts"
import { textStyle } from "../lib/text.ts"

export type DocumentCoverProps = InputPropsOf<typeof DocumentCoverContract>
export function DocumentCover(props: DocumentCoverProps) {
  const p = parseProps(DocumentCoverContract, props)
  return <figure data-dna="DocumentCover" className="flex flex-col gap-xs w-full min-w-none m-none" style={{ maxWidth: "calc(var(--dna-size-control-lg) * 7)" }}>
    <div className={`flex flex-col gap-md p-lg rounded-md stroke border-border-default ${toneFill[p.tone]}`} style={{ overflowWrap: "anywhere" }}>
      <div className={`font-text text-label-sm ${toneText[p.tone]}`}>{p.brand}</div>
      <div className={`${textStyle["heading.lg"]} text-fg-default`}>{p.title}</div>
      {p.subtitle && <div className="font-text text-body-sm text-fg-muted">{p.subtitle}</div>}
      {p.variant !== "typography" && <div aria-hidden="true" style={{ aspectRatio: "320 / 130" }}><Visual scene={COVER_ART[p.variant]} tone={p.tone} /></div>}
      {p.footer && <div className="font-text text-label-sm text-fg-muted">{p.footer}</div>}
    </div>
    <figcaption className="font-text text-label-sm text-fg-muted">Cover illustration</figcaption>
  </figure>
}
