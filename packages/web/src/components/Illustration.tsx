import { IllustrationContract, illustrationScene, parseProps, type InputPropsOf } from "@dna/contracts"
import { Visual } from "../lib/visual.tsx"

export type IllustrationProps = InputPropsOf<typeof IllustrationContract>
export function Illustration(props: IllustrationProps) {
  const p = parseProps(IllustrationContract, props)
  const scene = illustrationScene(p.recipe, p.motif)
  const units = { sm: 5, md: 7, lg: 9 }[p.size]
  return <div data-dna="Illustration" aria-hidden="true" className="w-full" style={{ maxWidth: `calc(var(--dna-size-control-lg) * ${units})`, aspectRatio: `${scene.width} / ${scene.height}` }}><Visual scene={scene} tone={p.tone} /></div>
}
