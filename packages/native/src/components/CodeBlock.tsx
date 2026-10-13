import { CodeBlockContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { ScrollView, Text, View } from "react-native"
import { useCopied } from "../lib/copy.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"

export type CodeBlockProps = InputPropsOf<typeof CodeBlockContract> & {
  /** Write the clipboard here (such as with expo-clipboard); React Native has none of its own. */
  onCopy?: (code: string) => void
}

/** Code in a box with its language or file name and a copy button, as on @dna/web. Unwrapped, it scrolls sideways. */
export function CodeBlock(props: CodeBlockProps) {
  const p = parseProps(CodeBlockContract, props)
  const { tokens, color } = useTheme()
  const [copied, markCopied] = useCopied()
  const code = { ...tokens.text["code.md"], fontWeight: tokens.text["code.md"].fontWeight as "400" }
  const label = tokens.text["label.sm"]
  const lines = p.code.split("\n")
  const title = p.filename ?? p.language ?? "Code"
  const body = (
    <View style={{ padding: tokens.space.md }}>
      {p.lineNumbers ? (
        lines.map((line, i) => (
          <View key={i} style={{ flexDirection: "row" }}>
            <Text aria-hidden style={{ ...code, width: code.fontSize * 2.4, paddingRight: tokens.space.md, textAlign: "right", color: color.fg.subtle }}>
              {i + 1}
            </Text>
            <Text selectable style={{ ...code, color: color.fg.default, flexShrink: p.wrap ? 1 : 0 }}>
              {line}
            </Text>
          </View>
        ))
      ) : (
        <Text selectable style={{ ...code, color: color.fg.default }}>
          {p.code}
        </Text>
      )}
    </View>
  )
  return (
    <View
      testID="dna:CodeBlock"
      role="group"
      accessibilityLabel={title}
      style={{ minWidth: 0, backgroundColor: color.bg.surface, borderWidth: tokens.borderWidth.default, borderColor: color.border.default, borderRadius: tokens.radius.md, overflow: "hidden" }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: tokens.space.sm,
          paddingLeft: tokens.space.md,
          paddingRight: tokens.space["2xs"],
          paddingVertical: tokens.space["2xs"],
          borderBottomWidth: tokens.borderWidth.default,
          borderBottomColor: color.border.default,
        }}
      >
        <Text numberOfLines={1} style={{ ...label, fontFamily: code.fontFamily, fontWeight: label.fontWeight as "500", color: color.fg.muted, flexShrink: 1 }}>
          {title}
        </Text>
        <EnclosedContext value>
          <Button
            label={copied ? "Copied" : "Copy code"}
            iconStart={copied ? "check" : "copy"}
            hideLabel
            variant="tertiary"
            size="sm"
            onPress={() => {
              markCopied()
              props.onCopy?.(p.code)
            }}
          />
        </EnclosedContext>
      </View>
      {p.wrap ? body : (
        <ScrollView horizontal showsHorizontalScrollIndicator>
          {body}
        </ScrollView>
      )}
    </View>
  )
}
