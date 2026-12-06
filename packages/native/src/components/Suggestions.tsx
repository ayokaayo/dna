import { parseProps, SuggestionsContract, type InputPropsOf } from "@dna/contracts"
import { Animated, Pressable, Text, View } from "react-native"
import { usePressScale } from "../lib/motion.ts"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"

export type SuggestionsProps = InputPropsOf<typeof SuggestionsContract> & { onSelect?: (pick: { id: string; prompt: string }) => void }

type Item = InputPropsOf<typeof SuggestionsContract>["items"][number]

/** Prompts as outlined chips; pressing one sends it. Stacked, each takes the full width, as on @dna/web. */
export function Suggestions(props: SuggestionsProps) {
  const p = parseProps(SuggestionsContract, props)
  const { tokens } = useTheme()
  const stack = p.layout === "stack"
  return (
    <View
      testID="dna:Suggestions"
      role="group"
      accessibilityLabel={p.label}
      style={{ flexDirection: stack ? "column" : "row", flexWrap: stack ? "nowrap" : "wrap", gap: tokens.space.xs, minWidth: 0 }}
    >
      {p.items.map((item) => (
        <Chip key={item.id} item={item} stretch={stack} onPress={() => props.onSelect?.({ id: item.id, prompt: item.prompt ?? item.label })} />
      ))}
    </View>
  )
}

function Chip({ item, stretch, onPress }: { item: Item; stretch: boolean; onPress: () => void }) {
  const { tokens, color } = useTheme()
  const press = usePressScale()
  const t = tokens.text["label.md"]
  const Glyph = item.icon ? ICONS[item.icon] : null
  return (
    <Animated.View style={[{ alignSelf: stretch ? "stretch" : "flex-start" }, press.style]}>
      <Pressable
        role="button"
        accessibilityLabel={item.label}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        onPress={onPress}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: tokens.space.xs,
          minHeight: tokens.controlSize.md,
          paddingHorizontal: tokens.space.sm,
          paddingVertical: tokens.space["2xs"],
          borderRadius: tokens.radius.md,
          borderWidth: tokens.borderWidth.default,
          borderColor: pressed ? color.border["control-hover"] : color.border.control,
          backgroundColor: pressed ? color.bg.neutral : "transparent",
        })}
      >
        {Glyph && <Glyph size={tokens.iconSize.sm} color={color.fg.muted} />}
        <Text style={{ ...t, fontWeight: t.fontWeight as "500", color: color.fg.default, flexShrink: 1 }}>{item.label}</Text>
      </Pressable>
    </Animated.View>
  )
}
