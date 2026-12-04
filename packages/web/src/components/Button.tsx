import { ButtonContract, placementIssues, type InputPropsOf } from "@dna/contracts"
import { use } from "react"
import { Button as AriaButton } from "react-aria-components"
import { EnclosedContext } from "../lib/enclosure.ts"
import { DialogActionContext } from "../lib/dialog-context.ts"
import { tv } from "../lib/tv.ts"
import { defined, parseProps } from "../lib/contract.ts"
import { ICONS } from "./Icon.tsx"
import { SpinnerGlyph } from "./Spinner.tsx"

export type ButtonProps = InputPropsOf<typeof ButtonContract> & { onPress?: () => void }

export const button = tv({
  base: [
    "motion-press inline-flex items-center justify-center gap-xs shrink-0 cursor-default select-none",
    "font-text text-label-md rounded-md stroke",
    // Disabled looks the same for every variant: hierarchy means nothing on a control you cannot use.
    "data-disabled:bg-bg-neutral data-disabled:border-transparent data-disabled:text-fg-disabled data-disabled:shadow-none",
  ],
  variants: {
    variant: {
      /** Solid: the one main action. */
      primary: "fill-accent text-fg-on-accent",
      /** Outline: supporting actions. Its stroke carries the hover, press and focus states. */
      secondary: "stroke-control bg-bg-surface text-fg-default data-hovered:bg-bg-canvas data-pressed:bg-bg-neutral",
      /** No box: low-emphasis actions, and icon buttons inside a component that draws the box. */
      tertiary: "focus-edge bg-transparent border-transparent text-fg-default data-hovered:bg-bg-neutral data-pressed:bg-bg-neutral-hover",
      danger: [
        "focus-edge bg-bg-danger border-transparent text-fg-on-danger",
        "data-hovered:bg-bg-danger-hover data-pressed:bg-bg-danger-hover",
      ],
    },
    size: { sm: "h-control-sm", md: "h-control-md", lg: "h-control-lg" },
    iconOnly: { true: "px-none", false: "" },
  },
  // Padding and width depend on both size and icon-only, so they live here; two padding classes on one
  // element would fight (classes are not merged), which once squeezed icon-only glyphs to nothing.
  compoundVariants: [
    { iconOnly: false, size: "sm", class: "px-sm" },
    { iconOnly: false, size: "md", class: "px-md" },
    { iconOnly: false, size: "lg", class: "px-lg" },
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
      isPending={p.isPending}
      type={p.type}
      onPress={() => {
        props.onPress?.()
        closeDialog?.()
      }}
      {...defined({ "aria-label": p.hideLabel ? p.label : undefined })}
      data-dna="Button"
    >
      {p.isPending ? <SpinnerGlyph className={glyph} /> : Start && <Start aria-hidden className={glyph} size="1em" />}
      {!p.hideLabel && p.label}
      {End && <End aria-hidden className={glyph} size="1em" />}
    </AriaButton>
  )
}
