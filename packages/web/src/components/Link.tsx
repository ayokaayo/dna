import { LinkContract, type InputPropsOf } from "@dna/contracts"
import { Link as AriaLink } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { textStyle } from "../lib/text.ts"
import { ICONS } from "./Icon.tsx"

export type LinkProps = InputPropsOf<typeof LinkContract> & { onPress?: () => void }

export function Link(props: LinkProps) {
  const p = parseProps(LinkContract, props)
  const Start = p.iconStart ? ICONS[p.iconStart] : null
  const End = p.external ? ICONS["external-link"] : p.iconEnd ? ICONS[p.iconEnd] : null
  return (
    <AriaLink
      href={p.href}
      {...(p.external && { target: "_blank", rel: "noopener noreferrer", "aria-label": `${p.label} (opens in a new tab)` })}
      {...(props.onPress && { onPress: props.onPress })}
      className={`link inline-flex items-center gap-2xs text-fg-default cursor-pointer ${textStyle[p.style]}`}
      data-dna="Link"
    >
      {Start && <Start aria-hidden className="size-icon-sm shrink-0" size="1em" />}
      <span data-link-label className="motion-colors">{p.label}</span>
      {End && <End aria-hidden className="size-icon-sm shrink-0" size="1em" />}
    </AriaLink>
  )
}
