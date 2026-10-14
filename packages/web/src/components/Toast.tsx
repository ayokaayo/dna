import { TOAST_ICONS, TOAST_SPOKEN, ToastContract, parseProps as parseContract, type InputPropsOf, type PropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import {
  Text as AriaText, UNSTABLE_Toast as AriaToast, UNSTABLE_ToastContent as ToastContent, UNSTABLE_ToastList as ToastList,
  UNSTABLE_ToastQueue as ToastQueue, UNSTABLE_ToastRegion as AriaToastRegion,
} from "react-aria-components"
import { EnclosedContext } from "../lib/enclosure.ts"
import { parseProps } from "../lib/contract.ts"
import { toneText } from "../lib/tone.ts"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"

export type ToastProps = InputPropsOf<typeof ToastContract> & { onAction?: () => void; onDismiss?: () => void }
type Parsed = PropsOf<typeof ToastContract>

const panel = "flex items-start gap-sm w-full max-w-dialog-sm p-sm bg-bg-raised stroke border-border-default rounded-md shadow-overlay text-start"

/** The toast's face: tone icon, title and description, then its action and close button. */
function Face({ p, text, onAction, onDismiss }: { p: Parsed; text: ReactNode; onAction?: (() => void) | undefined; onDismiss?: (() => void) | undefined }) {
  const Glyph = p.tone === "neutral" ? null : ICONS[TOAST_ICONS[p.tone]]
  return (
    <EnclosedContext value>
      {Glyph && (
        <span aria-hidden className={`flex items-center h-control-sm ${toneText[p.tone]}`}>
          <Glyph className="size-icon-md" size="1em" />
        </span>
      )}
      {text}
      {p.actionLabel && <Button label={p.actionLabel} size="sm" {...(onAction && { onPress: onAction })} />}
      {p.isDismissable && <Button label="Dismiss" iconStart="x" hideLabel variant="tertiary" size="sm" {...(onDismiss && { onPress: onDismiss })} />}
    </EnclosedContext>
  )
}

/** Pads the title so its first line is centred on a small control's height, like the icon and the buttons beside it. */
const textColumn = "flex-1 flex flex-col gap-3xs min-w-none font-text text-label-md py-[calc((var(--dna-size-control-sm)-1lh)/2)]"
const titleClass = "font-text text-label-md text-fg-default"
const descriptionClass = "font-text text-body-sm text-fg-muted"

/** A toast drawn in place, as a spec shows one. Apps show live toasts with showToast and one ToastRegion. */
export function Toast(props: ToastProps) {
  const p = parseProps(ToastContract, props)
  return (
    <div role={p.tone === "danger" ? "alert" : "status"} className={panel} data-dna="Toast">
      <Face
        p={p}
        onAction={props.onAction}
        onDismiss={props.onDismiss}
        text={
          <div className={textColumn}>
            <span className={titleClass}>
              <span className="sr-only">{TOAST_SPOKEN[p.tone]}</span>
              {p.title}
            </span>
            {p.description && <span className={descriptionClass}>{p.description}</span>}
          </div>
        }
      />
    </div>
  )
}

type Queued = Parsed & { onAction?: (() => void) | undefined }

/** The app's one toast queue. At most three show at once; the rest wait their turn. */
export const toastQueue = new ToastQueue<Queued>({ maxVisibleToasts: 3 })

/** How long a toast without an action stays. A toast with an action stays until dismissed, so the action stays reachable. */
export const TOAST_TIMEOUT_MS = 5000

/** Shows a toast in the app's ToastRegion. Returns a function that closes it. */
export function showToast(props: ToastProps, options: { timeout?: number } = {}): () => void {
  const p = parseContract(ToastContract, props)
  const timeout = options.timeout ?? (p.actionLabel ? undefined : TOAST_TIMEOUT_MS)
  const key = toastQueue.add({ ...p, onAction: props.onAction }, timeout === undefined ? {} : { timeout })
  return () => toastQueue.close(key)
}

/**
 * Place once near the root of the app. Toasts stack at the bottom end of the screen, beside a docked assistant
 * rather than over its composer; F6 moves focus into them.
 */
export function ToastRegion() {
  return (
    <AriaToastRegion queue={toastQueue} className="toast-region fixed bottom-md end-md start-md outline-none pointer-events-none">
      <ToastList<Queued> className="flex flex-col items-end gap-xs">
        {({ toast }) => (
          <AriaToast toast={toast} className={`motion-pop pointer-events-auto outline-none data-focus-visible:border-border-focus ${panel}`} data-dna="Toast">
            <Face
              p={toast.content}
              onAction={() => {
                toast.content.onAction?.()
                toastQueue.close(toast.key)
              }}
              onDismiss={() => toastQueue.close(toast.key)}
              text={
                <ToastContent className={textColumn}>
                  <AriaText slot="title" className={titleClass}>
                    <span className="sr-only">{TOAST_SPOKEN[toast.content.tone]}</span>
                    {toast.content.title}
                  </AriaText>
                  {toast.content.description && (
                    <AriaText slot="description" className={descriptionClass}>
                      {toast.content.description}
                    </AriaText>
                  )}
                </ToastContent>
              }
            />
          </AriaToast>
        )}
      </ToastList>
    </AriaToastRegion>
  )
}
