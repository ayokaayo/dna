import { AssistantPanelContract, type InputPropsOf } from "@dna/contracts"
import { use, type ReactNode } from "react"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { AssistantContext } from "../lib/shell.ts"
import { Button } from "./Button.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"

export type AssistantPanelProps = InputPropsOf<typeof AssistantPanelContract> & {
  /** The chat: a Conversation. */
  children?: ReactNode
  /** Before Close in the bar: up to two buttons or a menu. */
  actions?: ReactNode
}

/**
 * An assistant one press away on every screen: a bar as tall as the top bar (size.bar.md) with the sparkle, the
 * title, its actions and Close, over a Conversation that fills the rest. Inside an AppShell, the shell docks it
 * and opens it; on its own it fills its parent and has no Close.
 */
export function AssistantPanel(props: AssistantPanelProps) {
  const p = parseProps(AssistantPanelContract, props)
  const shell = use(AssistantContext)
  const Sparkle = ICONS.sparkle
  return (
    <aside aria-label={p.title} className="flex flex-col h-full min-h-none min-w-none bg-bg-surface text-fg-default" data-dna="AssistantPanel">
      <EnclosedContext value>
        <div className="flex items-center gap-xs shrink-0 h-bar-md ps-md pe-sm rule-bottom min-w-none">
          <Sparkle aria-hidden className="size-icon-md shrink-0" size="1em" />
          <span id={shell?.titleId} className="flex-1 font-text text-label-md truncate min-w-none">
            {p.title}
          </span>
          <LineIcons>
            {props.actions}
            {shell && <Button label={`Close ${p.title}`} hideLabel iconStart="x" variant="tertiary" onPress={() => shell.setOpen(false)} />}
          </LineIcons>
        </div>
      </EnclosedContext>
      <div className="flex flex-col flex-1 min-h-none min-w-none">{props.children}</div>
    </aside>
  )
}
