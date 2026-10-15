import { AvatarContract, initialsOf, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { parseProps } from "../lib/contract.ts"
import { tv } from "../lib/tv.ts"
import { toneFill, toneText } from "../lib/tone.ts"
import { Motif } from "./Motif.tsx"
import { StatusDot } from "./StatusDot.tsx"

export type AvatarProps = InputPropsOf<typeof AvatarContract>

const avatar = tv({
  base: "relative inline-flex shrink-0 items-center justify-center rounded-full select-none",
  variants: {
    size: {
      sm: "size-control-sm text-label-sm",
      md: "size-control-md text-label-md",
      lg: "size-control-lg text-label-md",
    },
  },
})

export function Avatar(props: AvatarProps) {
  const p = parseProps(AvatarContract, props)
  return <AvatarFace key={p.src ?? "initials"} {...p} />
}

function AvatarFace(p: ReturnType<typeof AvatarContract.props.parse>) {
  const [failed, setFailed] = useState(false)
  const picture = p.src && !failed
  return (
    <span
      {...(p.decorative ? { "aria-hidden": true } : { role: "img", "aria-label": p.status ? `${p.name}, ${p.status.label}` : p.name })}
      className={`${avatar({ size: p.size })} ${p.initialsStyle === "heading" ? "font-heading" : "font-text"}`}
      style={p.ring ? { padding: "var(--dna-space-3xs)", border: "var(--dna-border-width-default) solid var(--dna-color-border-default)" } : undefined}
      data-dna="Avatar"
    >
      <span className={`inline-flex size-full items-center justify-center overflow-hidden rounded-full ${toneFill[p.tone]} ${p.tone === "neutral" ? "text-fg-muted" : toneText[p.tone]}`}>
      {picture ? (
        <img src={p.src} alt="" className="size-full object-cover" onError={() => setFailed(true)} />
      ) : (
        initialsOf(p.name)
      )}
      </span>
      {(p.decoration !== "none" || p.status) && <span aria-hidden="true" className="absolute bottom-none right-none inline-flex items-center justify-center rounded-full bg-bg-surface p-3xs">
        {p.status ? <StatusDot {...p.status} /> : <Motif kind={p.decoration === "none" ? "sparkle" : p.decoration} tone={p.tone} size="sm" />}
      </span>}
    </span>
  )
}
