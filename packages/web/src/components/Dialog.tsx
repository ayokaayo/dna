import { DialogContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { EnclosedContext } from "../lib/enclosure.ts"
import { DialogActionContext } from "../lib/dialog-context.ts"
import { Dialog as AriaDialog, Heading, Modal, ModalOverlay } from "react-aria-components"
import { tv } from "../lib/tv.ts"
import { parseProps } from "../lib/contract.ts"

export type DialogProps = InputPropsOf<typeof DialogContract> & {
  children?: ReactNode
  /** Buttons at the bottom, primary last. Each closes the dialog unless it handles onPress itself. */
  actions?: ReactNode
  onClose?: () => void
  /** Controlled open state, for dialogs not opened by a DialogTrigger. */
  isOpen?: boolean
}

const panel = tv({
  base: "motion-pop flex flex-col gap-md w-full bg-bg-raised text-fg-default rounded-xl shadow-overlay p-xl outline-none",
  variants: { size: { sm: "max-w-dialog-sm", md: "max-w-dialog-md", lg: "max-w-dialog-lg" } },
})

export function Dialog(props: DialogProps) {
  const p = parseProps(DialogContract, props)
  return (
    <ModalOverlay
      className="motion-fade backdrop-blur-overlay fixed inset-none z-(--dna-layer-modal) grid place-items-center p-lg bg-overlay-scrim"
      isDismissable={p.isDismissable}
      isKeyboardDismissDisabled={!p.isDismissable}
      {...(props.isOpen !== undefined && { isOpen: props.isOpen })}
      onOpenChange={(open) => !open && props.onClose?.()}
    >
      <Modal className={panel({ size: p.size })}>
        <AriaDialog className="flex flex-col gap-md outline-none" data-dna="Dialog">
          {({ close }) => (
            <>
          <div className="flex flex-col gap-2xs">
            <Heading slot="title" className="font-heading text-heading-md">
              {p.title}
            </Heading>
            {p.description && <p className="font-text text-body-md text-fg-muted">{p.description}</p>}
          </div>
          <EnclosedContext value>{props.children}</EnclosedContext>
          {props.actions && (
            <DialogActionContext value={close}>
              <div className="flex flex-wrap justify-end gap-sm">
                <EnclosedContext value>{props.actions}</EnclosedContext>
              </div>
            </DialogActionContext>
          )}
            </>
          )}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  )
}
