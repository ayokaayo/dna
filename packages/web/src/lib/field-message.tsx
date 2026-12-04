import { FIELD_MESSAGE_ICONS, type FieldMessageTone } from "@dna/contracts"
import type { ReactNode } from "react"
import { FieldError, Text as AriaText } from "react-aria-components"
import { ICONS } from "../components/Icon.tsx"

export type Message = { tone: FieldMessageTone; text: string }

export const messageText: Record<FieldMessageTone, string> = {
  error: "text-fg-danger",
  success: "text-fg-success",
  info: "text-fg-info",
}
const spoken: Record<FieldMessageTone, string> = { error: "Error: ", success: "Success: ", info: "Info: " }

export const messageLine = (tone: FieldMessageTone) => `flex items-start gap-2xs font-text text-body-sm ${messageText[tone]}`

/** The tone icon, then the text. Screen readers hear the tone as a word, since the icon is decorative. */
export function MessageBody({ message }: { message: Message }) {
  const Glyph = ICONS[FIELD_MESSAGE_ICONS[message.tone]]
  return (
    <>
      <span aria-hidden className="flex items-center h-[1lh] shrink-0">
        <Glyph className="size-icon-sm" size="1em" />
      </span>
      <span className="min-w-none">
        <span className="sr-only">{spoken[message.tone]}</span>
        {message.text}
      </span>
    </>
  )
}

/**
 * The line under a React Aria field. An error goes through FieldError, so the field is invalid and announced;
 * success and info are descriptions. A message replaces the description while shown. `aside` sits at the end
 * of the line (the TextArea counter).
 */
export function FieldFoot({ message, description, aside }: { message?: Message | undefined; description?: string | undefined; aside?: ReactNode }) {
  if (message?.tone === "error") {
    return (
      <FieldError className={messageLine("error")}>
        <MessageBody message={message} />
      </FieldError>
    )
  }
  const line = message ? (
    <AriaText slot="description" className={`${messageLine(message.tone)} min-w-none`}>
      <MessageBody message={message} />
    </AriaText>
  ) : description !== undefined ? (
    <AriaText slot="description" className="font-text text-body-sm text-fg-muted min-w-none">
      {description}
    </AriaText>
  ) : null
  if (!aside) return line
  return (
    <div className="flex gap-sm justify-between items-start font-text text-body-sm text-fg-muted">
      {line ?? <span />}
      {aside}
    </div>
  )
}
