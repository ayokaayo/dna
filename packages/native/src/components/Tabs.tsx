import { parseProps, TabsContract, type InputPropsOf } from "@dna/contracts"
import { Children, useState, type ReactNode } from "react"
import { Pressable, ScrollView, Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { ICONS } from "./Icon.tsx"

export type TabsProps = InputPropsOf<typeof TabsContract> & { onChange?: (id: string) => void; children?: ReactNode }

/** Same as @dna/web: a quiet line under the row, covered under the selected tab by a thicker one in the text colour. */
export function Tabs(props: TabsProps) {
  const p = parseProps(TabsContract, props)
  const { tokens, color } = useTheme()
  const panels = Children.toArray(props.children)
  if (panels.length > 0 && panels.length !== p.tabs.length) {
    throw new Error(`<Tabs> has ${p.tabs.length} tabs and ${panels.length} panels; give one panel per tab, or none`)
  }
  const [selected, setSelected] = useState(p.defaultValue ?? p.tabs[0]!.id)
  const index = p.tabs.findIndex((t) => t.id === selected)
  const label = tokens.text["label.md"]
  const small = tokens.text["label.sm"]
  return (
    <View testID="dna:Tabs" style={{ gap: tokens.space.md, minWidth: 0 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
        <View
          testID="dna:TabList"
          role="tablist"
          accessibilityLabel={p.label}
          style={{ flexDirection: "row", borderBottomWidth: tokens.borderWidth.default, borderBottomColor: color.border.default }}
        >
          {p.tabs.map((t) => {
            const isSelected = t.id === selected
            const fg = t.isDisabled ? color.fg.disabled : isSelected ? color.fg.default : color.fg.muted
            const Glyph = t.icon ? ICONS[t.icon] : null
            return (
              <Pressable
                key={t.id}
                role="tab"
                accessibilityLabel={t.count === undefined ? t.label : `${t.label}, ${t.count}`}
                accessibilityState={{ selected: isSelected, disabled: t.isDisabled }}
                disabled={t.isDisabled}
                onPress={() => {
                  if (isSelected) return
                  setSelected(t.id)
                  props.onChange?.(t.id)
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: tokens.space["2xs"],
                  height: tokens.controlSize[p.size],
                  paddingHorizontal: tokens.space.sm,
                  // The selected line sits over the list's line, so the spot shows one line.
                  marginBottom: -tokens.borderWidth.default,
                  borderBottomWidth: tokens.borderWidth.focus,
                  borderBottomColor: isSelected && !t.isDisabled ? color.fg.default : "transparent",
                }}
              >
                {Glyph && <Glyph size={tokens.iconSize.sm} color={fg} />}
                <Text style={{ ...label, fontWeight: label.fontWeight as "500", color: fg }}>{t.label}</Text>
                {t.count !== undefined && (
                  <Text style={{ ...small, fontWeight: small.fontWeight as "500", color: color.fg.muted, fontVariant: ["tabular-nums"] }}>{t.count}</Text>
                )}
              </Pressable>
            )
          })}
        </View>
      </ScrollView>
      {panels.length > 0 && <View testID="dna:TabPanel">{panels[index]}</View>}
    </View>
  )
}
