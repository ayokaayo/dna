import { ListItemContract, type InputPropsOf } from "@dna/contracts"
import { Link as AriaLink } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { Avatar } from "./Avatar.tsx"
import { ICONS } from "./Icon.tsx"

export type ListItemProps = InputPropsOf<typeof ListItemContract> & { onPress?: () => void }

const row = "list-row flex items-center gap-sm min-w-none px-md py-xs min-h-control-lg text-fg-default motion-colors"

/** One row of a List. With href the whole row is one link, named by its title. */
export function ListItem(props: ListItemProps) {
  const p = parseProps(ListItemContract, props)
  const Glyph = p.icon ? ICONS[p.icon] : null
  const Chevron = ICONS["chevron-right"]
  const muted = p.isDisabled ? "" : "text-fg-muted"
  const body = (
    <>
      {Glyph && <Glyph aria-hidden className="size-icon-lg shrink-0" weight="duotone" size="1em" />}
      {p.avatar && <Avatar name={p.avatar.name} {...(p.avatar.src && { src: p.avatar.src })} size="md" decorative />}
      <span className="flex flex-col min-w-none flex-1">
        <span className="font-text text-label-md truncate">{p.title}</span>
        {p.description && <span className={`font-text text-body-sm truncate ${muted}`}>{p.description}</span>}
      </span>
      {p.meta && <span className={`font-text text-label-sm tabular-nums shrink-0 ${muted}`}>{p.meta}</span>}
      {p.href && <Chevron aria-hidden className={`size-icon-sm shrink-0 ${muted}`} size="1em" />}
    </>
  )
  if (p.href || props.onPress) {
    return (
      <AriaLink
        {...(p.href && { href: p.href })}
        {...(props.onPress && { onPress: props.onPress })}
        isDisabled={p.isDisabled}
        className={`${row} cursor-pointer`}
        data-dna="ListItem"
      >
        {body}
      </AriaLink>
    )
  }
  return (
    <div className={row} {...(p.isDisabled && { "aria-disabled": true })} data-dna="ListItem">
      {body}
    </div>
  )
}
