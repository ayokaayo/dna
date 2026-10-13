import { parseProps, TOAST_ICONS, TOAST_SPOKEN, ToastContract, type InputPropsOf, type PropsOf } from "@dna/contracts"
import { useSyncExternalStore } from "react"
import { Animated, Text, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useEnter } from "../lib/motion.ts"
import { toneText } from "../lib/tone.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"

export type ToastProps = InputPropsOf<typeof ToastContract> & { onAction?: () => void; onDismiss?: () => void }
type Parsed = PropsOf<typeof ToastContract>

/** The toast's face, the same as @dna/web: tone icon, title and description, then its action and close button. */
function Face({ p, onAction, onDismiss }: { p: Parsed; onAction?: (() => void) | undefined; onDismiss?: (() => void) | undefined }) {
  const { tokens, color } = useTheme()
  const Glyph = p.tone === "neutral" ? null : ICONS[TOAST_ICONS[p.tone]]
  const title = tokens.text["label.md"]
  const body = tokens.text["body.sm"]
  return (
    <EnclosedContext value>
      <View
        accessible
        accessibilityLabel={`${TOAST_SPOKEN[p.tone]}${p.title}${p.description ? `. ${p.description}` : ""}`}
        style={{ flex: 1, flexDirection: "row", gap: tokens.space.sm, alignItems: "flex-start" }}
      >
        {Glyph && (
          <View style={{ height: tokens.controlSize.sm, justifyContent: "center" }}>
            <Glyph size={tokens.iconSize.md} color={toneText(color, p.tone)} />
          </View>
        )}
        {/* The title's first line is centred on a small control's height, like the icon and the buttons beside it. */}
        <View style={{ flex: 1, gap: tokens.space["3xs"], paddingVertical: (tokens.controlSize.sm - title.lineHeight) / 2 }}>
          <Text style={{ ...title, fontWeight: title.fontWeight as "500", color: color.fg.default }}>{p.title}</Text>
          {p.description && <Text style={{ ...body, fontWeight: body.fontWeight as "400", color: color.fg.muted }}>{p.description}</Text>}
        </View>
      </View>
      {p.actionLabel && <Button label={p.actionLabel} size="sm" {...(onAction && { onPress: onAction })} />}
      {p.isDismissable && <Button label="Dismiss" iconStart="x" hideLabel variant="tertiary" size="sm" {...(onDismiss && { onPress: onDismiss })} />}
    </EnclosedContext>
  )
}

function usePanel() {
  const { tokens, color } = useTheme()
  return {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: tokens.space.sm,
    width: "100%" as const,
    maxWidth: tokens.dialogSize.sm,
    padding: tokens.space.sm,
    backgroundColor: color.bg.raised,
    borderWidth: tokens.borderWidth.default,
    borderColor: color.border.default,
    borderRadius: tokens.radius.md,
    boxShadow: tokens.shadow.overlay,
  }
}

/** A toast drawn in place, as a spec shows one. Apps show live toasts with showToast and one ToastRegion. */
export function Toast(props: ToastProps) {
  const p = parseProps(ToastContract, props)
  const panel = usePanel()
  return (
    <View
      testID="dna:Toast"
      {...(p.tone === "danger" ? { role: "alert" as const } : { accessibilityLiveRegion: "polite" as const })}
      style={panel}
    >
      <Face p={p} onAction={props.onAction} onDismiss={props.onDismiss} />
    </View>
  )
}

type Queued = { key: number; p: Parsed; onAction?: (() => void) | undefined }

let queue: Queued[] = []
let nextKey = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const close = (key: number) => {
  queue = queue.filter((t) => t.key !== key)
  emit()
}

/** How long a toast without an action stays. A toast with an action stays until dismissed. Same as @dna/web. */
export const TOAST_TIMEOUT_MS = 5000
const MAX_VISIBLE = 3

/** Shows a toast in the app's ToastRegion. Returns a function that closes it. */
export function showToast(props: ToastProps, options: { timeout?: number } = {}): () => void {
  const p = parseProps(ToastContract, props)
  const key = nextKey++
  queue = [...queue, { key, p, onAction: props.onAction }]
  emit()
  const timeout = options.timeout ?? (p.actionLabel ? undefined : TOAST_TIMEOUT_MS)
  if (timeout !== undefined) setTimeout(() => close(key), timeout)
  return () => close(key)
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const snapshot = () => queue

/** Place once at the root of the app, after the screens. Toasts stack at the bottom, above the home indicator. */
export function ToastRegion() {
  const toasts = useSyncExternalStore(subscribe, snapshot)
  const { tokens } = useTheme()
  return (
    <View
      testID="dna:ToastRegion"
      pointerEvents="box-none"
      style={{ position: "absolute", left: tokens.space.md, right: tokens.space.md, bottom: tokens.space["2xl"], gap: tokens.space.xs, alignItems: "center" }}
    >
      {toasts.slice(0, MAX_VISIBLE).map((t) => (
        <Live key={t.key} toast={t} />
      ))}
    </View>
  )
}

function Live({ toast }: { toast: Queued }) {
  const enter = useEnter(true)
  const panel = usePanel()
  return (
    <Animated.View
      testID="dna:Toast"
      {...(toast.p.tone === "danger" ? { role: "alert" as const } : { accessibilityLiveRegion: "polite" as const })}
      style={[panel, enter]}
    >
      <Face
        p={toast.p}
        onAction={() => {
          toast.onAction?.()
          close(toast.key)
        }}
        onDismiss={() => close(toast.key)}
      />
    </Animated.View>
  )
}
