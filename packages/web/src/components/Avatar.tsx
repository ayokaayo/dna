import { AvatarContract, initialsOf, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"
import { parseProps } from "../lib/contract.ts"
import { tv } from "../lib/tv.ts"

export type AvatarProps = InputPropsOf<typeof AvatarContract>

const avatar = tv({
  base: "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-bg-neutral text-fg-muted font-text select-none",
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
  const [failed, setFailed] = useState(false)
  const picture = p.src && !failed
  return (
    <span
      {...(p.decorative ? { "aria-hidden": true } : { role: "img", "aria-label": p.name })}
      className={avatar({ size: p.size })}
      data-dna="Avatar"
    >
      {picture ? (
        <img src={p.src} alt="" className="size-full object-cover" onError={() => setFailed(true)} />
      ) : (
        initialsOf(p.name)
      )}
    </span>
  )
}
