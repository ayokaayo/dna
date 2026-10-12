import { KbdContract, keyGlyph, keySpoken, type InputPropsOf } from "@dna/contracts"
import { parseProps } from "../lib/contract.ts"

export type KbdProps = InputPropsOf<typeof KbdContract>

export function Kbd(props: KbdProps) {
  const p = parseProps(KbdContract, props)
  return (
    <kbd className="inline-flex items-center gap-3xs font-code text-label-sm text-fg-muted" data-dna="Kbd">
      <span className="sr-only">{p.keys.map(keySpoken).join(" ")}</span>
      {p.keys.map((key, i) => (
        <kbd
          key={i}
          aria-hidden
          className="inline-flex items-center justify-center h-icon-lg min-w-icon-lg px-3xs rounded-sm border border-solid border-border-default bg-bg-sunken"
        >
          {keyGlyph(key)}
        </kbd>
      ))}
    </kbd>
  )
}
