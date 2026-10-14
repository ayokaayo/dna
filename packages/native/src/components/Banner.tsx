import { BANNER_ICONS, BANNER_SPOKEN, BannerContract, parseProps, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { Text, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { toneFill, toneText } from "../lib/tone.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"

export type BannerProps = InputPropsOf<typeof BannerContract> & {
  /** What to do about it, primary last: buttons or a link. */
  actions?: ReactNode
  onDismiss?: () => void
}

/** A message about the screen that stays until its cause goes, as on @dna/web: the tone's faint fill and icon, the text, then the actions. */
export function Banner(props: BannerProps) {
  const p = parseProps(BannerContract, props)
  const { tokens, color } = useTheme()
  const Glyph = p.tone === "neutral" ? null : ICONS[BANNER_ICONS[p.tone]]
  const title = tokens.text["label.md"]
  const body = tokens.text["body.sm"]
  return (
    <View
      testID="dna:Banner"
      {...(p.tone === "danger" ? { role: "alert" as const } : { accessibilityLiveRegion: "polite" as const })}
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: tokens.space.sm,
        padding: tokens.space.sm,
        paddingStart: tokens.space.md,
        borderRadius: tokens.radius.md,
        backgroundColor: toneFill(color, p.tone),
      }}
    >
      <EnclosedContext value>
        {Glyph && (
          <View style={{ height: tokens.controlSize.sm, justifyContent: "center" }}>
            <Glyph size={tokens.iconSize.md} color={toneText(color, p.tone)} />
          </View>
        )}
        <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: tokens.space.xs }}>
          <View
            accessible
            accessibilityLabel={`${BANNER_SPOKEN[p.tone]}${p.title}${p.description ? `. ${p.description}` : ""}`}
            style={{ flexGrow: 1, flexBasis: tokens.sidebarSize.md, gap: tokens.space["3xs"], paddingVertical: (tokens.controlSize.sm - title.lineHeight) / 2 }}
          >
            <Text style={{ ...title, fontWeight: title.fontWeight as "500", color: color.fg.default }}>{p.title}</Text>
            {p.description && <Text style={{ ...body, fontWeight: body.fontWeight as "400", color: color.fg.muted }}>{p.description}</Text>}
          </View>
          {props.actions && <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: tokens.space.xs }}>{props.actions}</View>}
        </View>
        {p.isDismissable && <Button label="Dismiss" iconStart="x" hideLabel variant="tertiary" size="sm" {...(props.onDismiss && { onPress: props.onDismiss })} />}
      </EnclosedContext>
    </View>
  )
}
