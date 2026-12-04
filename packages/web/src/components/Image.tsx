import { IMAGE_RATIOS, ImageContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState } from "react"

export type ImageProps = InputPropsOf<typeof ImageContract>
export function Image(props: ImageProps) {
  const p = parseProps(ImageContract, props)
  // A source owns its lifecycle: stale load/error events cannot affect its replacement.
  return <ImageContent key={p.src} {...p} />
}
function ImageContent(p: ReturnType<typeof ImageContract.props.parse>) {
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading")
  return <div data-dna="Image" {...(p.decorative ? { "aria-hidden": true } : { role: "img", "aria-label": p.alt })} className="relative w-full min-w-none overflow-hidden rounded-md bg-bg-neutral" style={{ aspectRatio: IMAGE_RATIOS[p.aspectRatio] }}>
    {state !== "error" && <img src={p.src} alt="" aria-hidden="true" className="absolute inset-none size-full" style={{ objectFit: p.fit, opacity: state === "loaded" ? 1 : 0 }} onLoad={() => setState("loaded")} onError={() => setState("error")} />}
    {!p.decorative && state !== "loaded" && <span aria-hidden="true" className="absolute inset-none flex items-center justify-center p-sm text-center font-text text-label-sm text-fg-muted">{state === "error" ? "Image unavailable" : "Loading image"}</span>}
  </div>
}
