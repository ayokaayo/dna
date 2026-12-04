import { SuggestionsContract, type InputPropsOf } from "@dna/contracts"
import { Button as AriaButton } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { ICONS } from "./Icon.tsx"

export type SuggestionsProps = InputPropsOf<typeof SuggestionsContract> & { onSelect?: (pick: { id: string; prompt: string }) => void }

const chip = [
  "stroke-control motion-press inline-flex items-center gap-xs min-h-control-md px-sm py-2xs rounded-md cursor-default select-none",
  "bg-transparent text-fg-default text-start font-text text-label-md data-pressed:bg-bg-neutral",
].join(" ")

/** Prompts as outlined chips; pressing one sends it. Stacked, each takes the full width for longer prompts. */
export function Suggestions(props: SuggestionsProps) {
  const p = parseProps(SuggestionsContract, props)
  return (
    <div role="group" aria-label={p.label} className={`flex gap-xs min-w-none ${p.layout === "stack" ? "flex-col items-stretch" : "flex-wrap"}`} data-dna="Suggestions">
      {p.items.map((item) => {
        const Glyph = item.icon ? ICONS[item.icon] : null
        return (
          <AriaButton key={item.id} className={chip} onPress={() => props.onSelect?.({ id: item.id, prompt: item.prompt ?? item.label })}>
            {Glyph && <Glyph aria-hidden className="size-icon-sm shrink-0 text-fg-muted" size="1em" />}
            <span className="min-w-none">{item.label}</span>
          </AriaButton>
        )
      })}
    </div>
  )
}
