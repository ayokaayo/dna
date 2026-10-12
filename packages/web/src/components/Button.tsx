import { ButtonContract, placementIssues, type InputPropsOf } from "@dna/contracts"
import { use } from "react"
import { Button as AriaButton } from "react-aria-components"
import { EnclosedContext } from "../lib/enclosure.ts"
import { DialogActionContext } from "../lib/dialog-context.ts"
import { tv } from "../lib/tv.ts"
import { defined, parseProps } from "../lib/contract.ts"
import { ICONS } from "./Icon.tsx"

export type ButtonProps = InputPropsOf<typeof ButtonContract> & { onPress?: () => void }

export const button = tv({
  base: [
    "inline-flex items-center justify-center gap-xs shrink-0 cursor-default select-none",
    "font-text text-label-md rounded-md border outline-none",
    "motion-press",
    "data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-border-focus",
    "data-disabled:bg-bg-neutral data-disabled:text-fg-disabled data-disabled:border-transparent",
  ],
  variants: {
    variant: {
      primary: "bg-bg-accent border-border-accent text-fg-on-accent data-hovered:bg-bg-accent-hover data-pressed:bg-bg-accent-hover",
      secondary: "bg-bg-neutral border-transparent text-fg-default data-hovered:bg-bg-neutral-hover data-pressed:bg-bg-neutral-hover",
      ghost: "bg-transparent border-transparent text-fg-default data-hovered:bg-bg-neutral data-pressed:bg-bg-neutral-hover",
      danger: "bg-bg-danger border-transparent text-fg-on-danger data-hovered:bg-bg-danger-hover data-pressed:bg-bg-danger-hover",
    },
    size: { sm: "h-control-sm px-sm", md: "h-control-md px-md", lg: "h-control-lg px-lg" },
    iconOnly: { true: "px-none" },
  },
  compoundVariants: [
    { iconOnly: true, size: "sm", class: "w-control-sm" },
    { iconOnly: true, size: "md", class: "w-control-md" },
    { iconOnly: true, size: "lg", class: "w-control-lg" },
  ],
})

export function Button(props: ButtonProps) {
  const p = parseProps(ButtonContract, props)
  const misplaced = placementIssues(ButtonContract, props, use(EnclosedContext))
  if (misplaced.length > 0) throw new Error(`<Button> ${misplaced.join(" ")}`)
  const Start = p.iconStart ? ICONS[p.iconStart] : null
  const End = p.iconEnd && !p.hideLabel ? ICONS[p.iconEnd] : null
  const glyph = p.size === "lg" ? "size-icon-md" : "size-icon-sm"
  const closeDialog = use(DialogActionContext)
  return (
    <AriaButton
      className={button({ variant: p.variant, size: p.size, iconOnly: p.hideLabel })}
      isDisabled={p.isDisabled}
      type={p.type}
      onPress={() => {
        props.onPress?.()
        closeDialog?.()
      }}
      {...defined({ "aria-label": p.hideLabel ? p.label : undefined })}
      data-dna="Button"
    >
      {Start && <Start aria-hidden className={glyph} size="1em" />}
      {!p.hideLabel && p.label}
      {End && <End aria-hidden className={glyph} size="1em" />}
    </AriaButton>
  )
}
