import { AttachmentContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Text, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"
import { SpinnerGlyph } from "./Spinner.tsx"
import { Hug } from "../lib/hug.tsx"

export type AttachmentProps = InputPropsOf<typeof AttachmentContract> & { onRemove?: () => void }

const KIND_ICON = { file: "file", image: "image", code: "code", data: "database" } as const

/** A file in a small box, as on @dna/web. */
export function Attachment(props: AttachmentProps) {
  const p = parseProps(AttachmentContract, props)
  const { tokens, color } = useTheme()
  const Glyph = ICONS[KIND_ICON[p.kind]]
  const meta =
    p.status === "uploading" ? `Uploading${p.progress !== undefined ? `, ${Math.round(p.progress)}%` : ""}` : p.status === "error" ? (p.error ?? "Upload failed") : p.size
  const t = (name: "label.md" | "label.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "500" })
  const error = p.status === "error"
  return (
    <Hug>
      <View
        testID="dna:Attachment"
        role="group"
        accessibilityLabel={p.name}
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          flexShrink: 1,
          minWidth: 0,
          gap: tokens.space.xs,
          paddingLeft: tokens.space.sm,
          paddingRight: tokens.space["2xs"],
          paddingVertical: tokens.space.sm,
          borderWidth: tokens.borderWidth.default,
          borderColor: error ? color.border.danger : color.border.default,
          borderRadius: tokens.radius.md,
          overflow: "hidden",
        }}
      >
        <EnclosedContext value>
          {/* The icon sits on the name's line, not between the name and its size. */}
          <View aria-hidden style={{ height: tokens.text["label.md"].lineHeight, justifyContent: "center" }}>
            {p.status === "uploading" ? (
              <SpinnerGlyph size={tokens.iconSize.md} color={color.fg.muted} />
            ) : (
              <LineIcons>
                <Glyph size={tokens.iconSize.md} color={error ? color.fg.danger : color.fg.muted} />
              </LineIcons>
            )}
          </View>
          <View accessible accessibilityLabel={[p.name, meta].filter(Boolean).join(", ")} style={{ flexShrink: 1 }}>
            <Text numberOfLines={1} style={{ ...t("label.md"), color: color.fg.default }}>{p.name}</Text>
            {meta && <Text numberOfLines={1} style={{ ...t("label.sm"), color: error ? color.fg.danger : color.fg.muted }}>{meta}</Text>}
          </View>
          {p.removable ? (
            <View style={{ alignSelf: "center" }}>
              <LineIcons>
                <Button label={`Remove ${p.name}`} iconStart="x" hideLabel variant="tertiary" size="sm" onPress={() => props.onRemove?.()} />
              </LineIcons>
            </View>
          ) : (
            <View style={{ width: tokens.space["2xs"] }} />
          )}
          {p.status === "uploading" && p.progress !== undefined && (
            <View aria-hidden style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: tokens.space["3xs"], backgroundColor: color.bg.neutral }}>
              <View style={{ height: "100%", width: `${p.progress}%`, backgroundColor: color.fg.default }} />
            </View>
          )}
        </EnclosedContext>
      </View>
    </Hug>
  )
}
