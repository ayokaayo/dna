import { MenuContract, type InputPropsOf } from "@dna/contracts"
import { Fragment } from "react"
import { Menu as AriaMenu, MenuItem, MenuTrigger, Popover, Separator } from "react-aria-components"
import { DialogActionContext } from "../lib/dialog-context.ts"
import { parseProps } from "../lib/contract.ts"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"

export type MenuProps = InputPropsOf<typeof MenuContract> & { onAction?: (id: string) => void }

const item = [
  "flex items-center gap-xs px-sm h-control-sm cursor-default outline-none whitespace-nowrap",
  "font-text text-label-md",
  "data-hovered:bg-bg-neutral data-focused:bg-bg-neutral data-pressed:bg-bg-neutral-hover",
  "data-disabled:text-fg-disabled",
].join(" ")

/** The trigger is a Button (a chevron follows a visible label); the list opens in a panel on the overlay preset. */
export function Menu(props: MenuProps) {
  const p = parseProps(MenuContract, props)
  return (
    <MenuTrigger>
      {/* A Menu inside a Dialog's actions must open, not close the dialog. */}
      <DialogActionContext value={null}>
        <Button
          label={p.label}
          variant={p.variant}
          size={p.size}
          hideLabel={p.hideLabel}
          isDisabled={p.isDisabled}
          {...(p.iconStart && { iconStart: p.iconStart })}
          {...(!p.hideLabel && { iconEnd: "chevron-down" as const })}
        />
      </DialogActionContext>
      <Popover
        offset={4}
        placement="bottom start"
        className="motion-pop min-w-(--trigger-width) bg-bg-raised stroke border-border-default shadow-overlay py-2xs outline-none"
      >
        <AriaMenu className="outline-none max-h-dialog-sm overflow-auto" onAction={(key) => props.onAction?.(String(key))} data-dna="Menu">
          {p.items.map((i) => {
            const Glyph = i.icon ? ICONS[i.icon] : null
            return (
              <Fragment key={i.id}>
                {i.separatorBefore && <Separator className="h-(--dna-border-width-default) bg-border-default my-2xs" />}
                <MenuItem
                  id={i.id}
                  textValue={i.label}
                  isDisabled={i.isDisabled}
                  className={`${item} ${i.variant === "danger" ? "text-fg-danger" : "text-fg-default"}`}
                >
                  {Glyph && <Glyph aria-hidden className="size-icon-sm shrink-0" size="1em" />}
                  <span className="flex-1">{i.label}</span>
                  {i.shortcut && <kbd className="ps-md font-text text-label-sm text-fg-muted">{i.shortcut}</kbd>}
                </MenuItem>
              </Fragment>
            )
          })}
        </AriaMenu>
      </Popover>
    </MenuTrigger>
  )
}
