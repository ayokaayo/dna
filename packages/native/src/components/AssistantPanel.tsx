import { AssistantPanelContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { use, type ReactNode } from "react"
import { Text, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { AssistantContext } from "../lib/shell.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"
import { ICONS, LineIcons } from "./Icon.tsx"

export type AssistantPanelProps = InputPropsOf<typeof AssistantPanelContract> & {
  /** The chat: a Conversation. */
  children?: ReactNode
  /** Before Close in the bar: up to two buttons or a menu. */
  actions?: ReactNode
}

/**
 * An assistant one press away on every screen, as on @dna/web: a bar with the sparkle, the title, its actions
 * and Close, over a Conversation that fills the rest. Inside an AppShell, the shell docks it and opens it.
 */
export function AssistantPanel(props: AssistantPanelProps) {
  const p = parseProps(AssistantPanelContract, props)
  const { tokens, color } = useTheme()
  const shell = use(AssistantContext)
  const Sparkle = ICONS.sparkle
  const label = tokens.text["label.md"]
  return (
    <View testID="dna:AssistantPanel" role="complementary" accessibilityLabel={p.title} style={{ flex: 1, minWidth: 0, backgroundColor: color.bg.surface }}>
      <EnclosedContext value>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: tokens.space.xs,
            height: tokens.barSize.md,
            paddingStart: tokens.space.md,
            paddingEnd: tokens.space.sm,
            borderBottomWidth: tokens.borderWidth.default,
            borderBottomColor: color.border.default,
          }}
        >
          <Sparkle size={tokens.iconSize.md} color={color.fg.default} />
          <Text nativeID={shell?.titleId} numberOfLines={1} style={{ ...label, fontWeight: label.fontWeight as "400", color: color.fg.default, flex: 1 }}>
            {p.title}
          </Text>
          <LineIcons>
            {props.actions}
            {shell && <Button label={`Close ${p.title}`} hideLabel iconStart="x" variant="tertiary" onPress={() => shell.setOpen(false)} />}
          </LineIcons>
        </View>
      </EnclosedContext>
      <View style={{ flex: 1, minHeight: 0, minWidth: 0 }}>{props.children}</View>
    </View>
  )
}
