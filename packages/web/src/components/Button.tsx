import { ButtonContract, type InputPropsOf } from "@dna/contracts"
import { use } from "react"
import { Button as AriaButton } from "react-aria-components"
import { DialogActionContext } from "../lib/dialog-context.ts"
import { tv } from "../lib/tv.ts"
import { defined, useContractProps } from "../lib/contract.ts"
import { ICONS } from "./Icon.tsx"

export type ButtonProps = InputPropsOf<typeof ButtonContract> & { onPress?: () => void }

export const button = tv({
  base: [
    "inline-flex items-center justify-center gap-xs shrink-0 cursor-default select-none",
    "font-text text-label-md rounded-md border border-transparent outline-none",
    "transition-colors duration-(--dna-duration-fast) ease-standard",
    "data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-border-focus",
    "data-disabled:bg-bg-neutral data-disabled:text-fg-disabled data-disabled:border-transparent",
  ],
  variants: {
    variant: {
      primary: "bg-bg-accent text-fg-on-accent data-hovered:bg-bg-accent-hover data-pressed:bg-bg-accent-hover",
      secondary: "bg-bg-neutral text-fg-default data-hovered:bg-bg-neutral-hover data-pressed:bg-bg-neutral-hover",
      ghost: "bg-transparent text-fg-default data-hovered:bg-bg-neutral data-pressed:bg-bg-neutral-hover",
      danger: "bg-bg-danger text-fg-on-danger data-hovered:bg-bg-danger-hover data-pressed:bg-bg-danger-hover",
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
  const p = useContractProps(ButtonContract, props)
  const Glyph = p.icon ? ICONS[p.icon] : null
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
      {Glyph && <Glyph aria-hidden className={p.size === "lg" ? "size-icon-md" : "size-icon-sm"} size="1em" />}
      {!p.hideLabel && p.label}
    </AriaButton>
  )
}
