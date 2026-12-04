import { CodeBlockContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { ScrollView, Text, View } from "react-native"
import { useCopied } from "../lib/copy.ts"
import { IconAction, IconActions } from "../lib/agent.tsx"
import { useTheme } from "../theme.tsx"

export type CodeBlockProps = InputPropsOf<typeof CodeBlockContract> & {
  /** Write the clipboard here (such as with expo-clipboard); React Native has none of its own. */
  onCopy?: (code: string) => void
}

/** Code on a sunken fill, no stroke, with its language or file name and a copy button, as on @dna/web. Unwrapped, it scrolls sideways. */
export function CodeBlock(props: CodeBlockProps) {
  const p = parseProps(CodeBlockContract, props)
  const { tokens, color } = useTheme()
  const [copied, markCopied] = useCopied()
  const code = { ...tokens.text["code.md"], fontWeight: tokens.text["code.md"].fontWeight as "400" }
  const label = tokens.text["label.sm"]
  const lines = p.code.split("\n")
  const title = p.filename ?? p.language ?? "Code"
  const body = (
    <View style={{ paddingHorizontal: tokens.space.md, paddingTop: tokens.space["2xs"], paddingBottom: tokens.space.md }}>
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
      style={{ minWidth: 0, backgroundColor: color.bg.sunken, borderWidth: tokens.borderWidth.default, borderColor: color.border.default, borderRadius: tokens.radius.md, overflow: "hidden" }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: tokens.space.sm,
          paddingHorizontal: tokens.space.md,
          paddingTop: tokens.space["2xs"],
        }}
      >
        <Text numberOfLines={1} style={{ ...label, fontFamily: code.fontFamily, fontWeight: label.fontWeight as "500", color: color.fg.muted, flexShrink: 1 }}>
          {title}
        </Text>
        <IconActions label="Code actions" align="end">
          <IconAction
            label={copied ? "Copied" : "Copy code"}
            icon={copied ? "check" : "copy"}
            onPress={() => {
              markCopied()
              props.onCopy?.(p.code)
            }}
          />
        </IconActions>
      </View>
      {p.wrap ? body : (
        <ScrollView horizontal showsHorizontalScrollIndicator>
          {body}
        </ScrollView>
      )}
    </View>
  )
}
