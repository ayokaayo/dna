import { DrawerContract, type InputPropsOf } from "@dna/contracts"
import { useId, type ReactNode } from "react"
import { Button as AriaButton, Dialog as AriaDialog, DialogTrigger, Heading, Modal, ModalOverlay } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { DialogActionContext } from "../lib/dialog-context.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { tv } from "../lib/tv.ts"
import { ICONS } from "./Icon.tsx"

export type DrawerProps = InputPropsOf<typeof DrawerContract> & {
  children?: ReactNode
  /** Overlay only: the Button that opens it. */
  trigger?: ReactNode
  /** Buttons pinned to the bottom, primary last. In an overlay each closes it unless it handles onPress itself. */
  actions?: ReactNode
  onClose?: () => void
  /** Overlay only: controlled open state, for a drawer opened by something other than its trigger. */
  isOpen?: boolean
}

const panel = tv({
  base: "flex flex-col min-h-none bg-bg-surface text-fg-default",
  variants: {
    size: { sm: "w-dialog-sm", md: "w-dialog-md", lg: "w-dialog-lg" },
    mode: { inline: "h-full stroke border-border-default", overlay: "motion-drawer h-full max-w-full shadow-overlay outline-none" },
  },
})

const closeButton = [
  "motion-press focus-edge inline-flex items-center justify-center shrink-0 size-control-sm rounded-sm border-none bg-transparent cursor-default",
  "text-fg-muted data-hovered:bg-bg-neutral data-hovered:text-fg-default data-pressed:bg-bg-neutral-hover",
].join(" ")

function Body(props: { p: ReturnType<typeof DrawerContract.props.parse>; titleId?: string; close?: () => void; children?: ReactNode; actions?: ReactNode }) {
  const { p } = props
  const X = ICONS.x
  return (
    <>
      <header className="flex items-start gap-sm px-lg pt-lg pb-md">
        <div className="flex flex-col gap-2xs flex-1 min-w-none">
          {props.titleId ? (
            <h2 id={props.titleId} className="font-heading text-heading-md">{p.title}</h2>
          ) : (
            <Heading slot="title" className="font-heading text-heading-md">{p.title}</Heading>
          )}
          {p.description && <p className="font-text text-body-sm text-fg-muted">{p.description}</p>}
        </div>
        {p.isDismissable && props.close && (
          <AriaButton className={closeButton} aria-label="Close" onPress={props.close}>
            <X aria-hidden className="size-icon-md" size="1em" />
          </AriaButton>
        )}
      </header>
      <div className="flex flex-col gap-md flex-1 min-h-none overflow-y-auto px-lg pb-lg">
        <EnclosedContext value>{props.children}</EnclosedContext>
      </div>
      {props.actions && (
        <footer className="flex flex-wrap justify-end gap-sm px-lg py-md drawer-foot">
          <EnclosedContext value>{props.actions}</EnclosedContext>
        </footer>
      )}
    </>
  )
}

/**
 * A side panel. Inline it is an aside beside the page, so the page stays usable; as an overlay it is a modal
 * that slides in from the end, built on React Aria's Modal like Dialog.
 */
export function Drawer(props: DrawerProps) {
  const p = parseProps(DrawerContract, props)
  const titleId = useId()
  if (p.mode === "inline") {
    return (
      <aside aria-labelledby={titleId} className={panel({ size: p.size, mode: "inline" })} data-dna="Drawer">
        <Body p={p} titleId={titleId} {...(props.onClose && { close: props.onClose })} actions={props.actions}>
          {props.children}
        </Body>
      </aside>
    )
  }
  const overlay = (
    <ModalOverlay
      className="motion-fade fixed inset-none z-(--dna-layer-modal) flex justify-end bg-overlay-scrim"
      isDismissable={p.isDismissable}
      isKeyboardDismissDisabled={!p.isDismissable}
      {...(props.isOpen !== undefined && { isOpen: props.isOpen })}
      onOpenChange={(open) => !open && props.onClose?.()}
    >
      <Modal className={panel({ size: p.size, mode: "overlay" })}>
        <AriaDialog className="flex flex-col h-full min-h-none outline-none" data-dna="Drawer">
          {({ close }) => (
            <DialogActionContext value={close}>
              <Body p={p} close={close} actions={props.actions}>
                {props.children}
              </Body>
            </DialogActionContext>
          )}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  )
  if (!props.trigger) return overlay
  return (
    <DialogTrigger defaultOpen={p.defaultOpen}>
      {props.trigger}
      {overlay}
    </DialogTrigger>
  )
}
