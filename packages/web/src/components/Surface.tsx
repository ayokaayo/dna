import { SurfaceContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { EnclosedContext } from "../lib/enclosure.ts"
import { tv } from "../lib/tv.ts"
import { parseProps } from "../lib/contract.ts"
import { padding } from "../lib/space.ts"

export type SurfaceProps = InputPropsOf<typeof SurfaceContract> & { children?: ReactNode }

const surface = tv({
  base: "min-w-none text-fg-default",
  variants: {
    background: { canvas: "bg-bg-canvas", surface: "bg-bg-surface", raised: "bg-bg-raised", sunken: "bg-bg-sunken" },
    radius: { none: "rounded-none", sm: "rounded-sm", md: "rounded-md", lg: "rounded-lg", xl: "rounded-xl", full: "rounded-full" },
    border: { true: "stroke border-border-default" },
    shadow: { raised: "shadow-raised", overlay: "shadow-overlay", halo: "shadow-halo" },
    pattern: { none: "", dots: "surface-pattern", grid: "surface-pattern", diagonal: "surface-pattern" },
  },
})

export function Surface(props: SurfaceProps) {
  const p = parseProps(SurfaceContract, props)
  return (
    <div className={`${surface(p)} ${padding[p.padding]}`} data-dna="Surface" data-pattern={p.pattern === "none" ? undefined : p.pattern}>
      <EnclosedContext value>{props.children}</EnclosedContext>
    </div>
  )
}
