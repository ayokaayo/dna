import { BANNER_ICONS, BANNER_SPOKEN, BannerContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { toneFill, toneText } from "../lib/tone.ts"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"

export type BannerProps = InputPropsOf<typeof BannerContract> & {
  /** What to do about it, primary last: buttons or a link. */
  actions?: ReactNode
  onDismiss?: () => void
}

/**
 * A message about the page that stays until its cause goes: a band in the tone's faint fill, its icon, the title
 * and detail, then the actions. The actions sit beside the text while there is room and move under it when not.
 */
export function Banner(props: BannerProps) {
  const p = parseProps(BannerContract, props)
  const Glyph = p.tone === "neutral" ? null : ICONS[BANNER_ICONS[p.tone]]
  return (
    <div role={p.tone === "danger" ? "alert" : "status"} className={`flex items-start gap-sm min-w-none p-sm ps-md rounded-md ${toneFill[p.tone]}`} data-dna="Banner" data-tone={p.tone}>
      <EnclosedContext value>
        {Glyph && (
          <span aria-hidden className={`flex items-center h-control-sm ${toneText[p.tone]}`}>
            <Glyph className="size-icon-md" size="1em" />
          </span>
        )}
        <div className="flex flex-1 flex-wrap items-center gap-xs min-w-none">
          {/* The text keeps about a sidebar's width before the actions wrap under it. Its first line is centred on a
              small control's height, like the icon and the buttons. */}
          <div className="flex flex-col gap-3xs grow basis-sidebar-md min-w-none py-[calc((var(--dna-size-control-sm)-1lh)/2)] font-text text-label-md">
            <span className="font-text text-label-md text-fg-default">
              <span className="sr-only">{BANNER_SPOKEN[p.tone]}</span>
              {p.title}
            </span>
            {p.description && <span className="font-text text-body-sm text-fg-muted">{p.description}</span>}
          </div>
          {props.actions && <div className="flex flex-wrap items-center gap-xs">{props.actions}</div>}
        </div>
        {p.isDismissable && <Button label="Dismiss" iconStart="x" hideLabel variant="tertiary" size="sm" {...(props.onDismiss && { onPress: props.onDismiss })} />}
      </EnclosedContext>
    </div>
  )
}
