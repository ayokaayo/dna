import type { IconNameValue } from "@dna/contracts"
import type { ReactNode } from "react"
import { Pressable, Text, View } from "react-native"
import { ICONS, LineIcons } from "../components/Icon.tsx"
import { SpinnerGlyph } from "../components/Spinner.tsx"
import { useTheme } from "../theme.tsx"

export type WorkState = "pending" | "running" | "done" | "failed" | "skipped" | "error" | "denied"

/** The words a work state is spoken as, as on @dna/web. */
export const STATE_WORDS: Record<WorkState, string> = {
  pending: "To do", running: "Running", done: "Done", failed: "Failed", skipped: "Skipped", error: "Failed", denied: "Denied",
}

/** The mark before a step or tool call, as on @dna/web: ring, spinner, check, cross or dash, in line form. Drawn only. */
export function StateMark({ state }: { state: WorkState }) {
  const { tokens, color } = useTheme()
  const size = tokens.iconSize.sm
  if (state === "running") return <SpinnerGlyph size={size} color={color.fg.muted} />
  if (state === "pending") {
    return <View aria-hidden style={{ width: size, height: size, borderRadius: size, borderWidth: tokens.borderWidth.default, borderColor: color.border.control }} />
  }
  const glyph = { done: "check-circle", failed: "x-circle", error: "x-circle", denied: "x-circle", skipped: "minus" } as const
  const tone = { done: color.fg.success, failed: color.fg.danger, error: color.fg.danger, denied: color.fg.muted, skipped: color.fg.subtle }
  const Glyph = ICONS[glyph[state]]
  return (
    <View aria-hidden>
      <LineIcons>
        <Glyph size={size} color={tone[state]} />
      </LineIcons>
    </View>
  )
}

export const paragraphs = (text: string) => text.split(/\n\s*\n/).filter((s) => s.trim() !== "")

/** The box an agent's request sits in, as on @dna/web: one light stroke, no fill, nothing inside boxed again. */
export function useBox() {
  const { tokens, color } = useTheme()
  return {
    padding: tokens.space.md,
    borderWidth: tokens.borderWidth.default,
    borderColor: color.border.default,
    borderRadius: tokens.radius.md,
    minWidth: 0,
  }
}

/** A request's head, as on @dna/web: icon centred on the title's first line, title, quiet description, an end piece. */
export function RequestHead({ icon, iconColor, title, description, end }: {
  icon: IconNameValue
  iconColor?: string
  title: string
  description?: string | undefined
  end?: ReactNode
}) {
  const { tokens, color } = useTheme()
  const heading = tokens.text["heading.sm"]
  const sm = tokens.text["body.sm"]
  const Glyph = ICONS[icon]
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: tokens.space.xs }}>
      <View aria-hidden style={{ height: heading.lineHeight, justifyContent: "center" }}>
        <LineIcons>
          <Glyph size={tokens.iconSize.md} color={iconColor ?? color.fg.muted} />
        </LineIcons>
      </View>
      <View style={{ flex: 1, gap: tokens.space["2xs"] }}>
        <Text role="heading" style={{ ...heading, fontWeight: heading.fontWeight as "500", color: color.fg.default }}>{title}</Text>
        {description && <Text style={{ ...sm, fontWeight: sm.fontWeight as "400", color: color.fg.muted }}>{description}</Text>}
      </View>
      {end && <View style={{ height: heading.lineHeight, justifyContent: "center" }}>{end}</View>}
    </View>
  )
}

/**
 * A run of icon actions, as on @dna/web: line glyphs at the medium icon size, muted until pressed, pulled back so the
 * first glyph lines up with the text edge.
 */
export function IconActions({ label, children, align = "start" }: { label: string; children: ReactNode; align?: "start" | "end" }) {
  const { tokens } = useTheme()
  const pull = -(tokens.controlSize.sm - tokens.iconSize.md) / 2
  return (
    <LineIcons>
      <View role="toolbar" accessibilityLabel={label} style={{ flexDirection: "row", gap: tokens.space["3xs"], ...(align === "start" ? { marginLeft: pull } : { marginRight: pull }) }}>
        {children}
      </View>
    </LineIcons>
  )
}

/** One icon action: boxless, named for screen readers, its glyph muted until pressed. */
export function IconAction({ label, icon, onPress }: { label: string; icon: IconNameValue; onPress: () => void }) {
  const { tokens, color } = useTheme()
  const Glyph = ICONS[icon]
  const size = tokens.controlSize.sm
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ width: size, height: size, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.md, backgroundColor: pressed ? color.bg.neutral : "transparent" })}
    >
      {({ pressed }) => <Glyph size={tokens.iconSize.md} color={pressed ? color.fg.default : color.fg.muted} />}
    </Pressable>
  )
}

/** An icon action that stays on, like a rating: on, its glyph darkens and takes the fill form. */
export function IconToggle({ label, icon, on, onPress }: { label: string; icon: IconNameValue; on: boolean; onPress: () => void }) {
  const { tokens, color } = useTheme()
  const Glyph = ICONS[icon]
  const size = tokens.controlSize.sm
  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={({ pressed }) => ({ width: size, height: size, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.md, backgroundColor: pressed ? color.bg.neutral : "transparent" })}
    >
      <Glyph size={tokens.iconSize.md} color={on ? color.fg.default : color.fg.muted} {...(on && { weight: "fill" as const })} />
    </Pressable>
  )
}
