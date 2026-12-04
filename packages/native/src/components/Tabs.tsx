import { parseProps, TabsContract, type InputPropsOf, type PropsOf } from "@dna/contracts"
import { Children, useState, type ReactNode } from "react"
import { Pressable, ScrollView, Text, View } from "react-native"
import Svg, { Polygon } from "react-native-svg"
import { useTheme } from "../theme.tsx"
import { CounterMark } from "./Counter.tsx"
import { ICONS } from "./Icon.tsx"

export type TabsProps = InputPropsOf<typeof TabsContract> & { onChange?: (id: string) => void; children?: ReactNode }
type Parsed = PropsOf<typeof TabsContract>
type TabItem = Parsed["tabs"][number]

/** What every style's tab says to screen readers: label, step and done state, count. Same as @dna/web. */
function spoken(t: TabItem, i: number, variant: Parsed["variant"]) {
  let s = t.label
  if (variant === "progress") s += `, step ${i + 1}${t.isComplete ? ", done" : ""}`
  if (t.count !== undefined) s += `, ${t.count}`
  return s
}

/**
 * Tabs in three styles, as on @dna/web. line: underlined. progress: arrow-shaped steps that fill the row.
 * index: a tray where only the selected tab is boxed. progress and index draw their icons duotone.
 */
export function Tabs(props: TabsProps) {
  const p = parseProps(TabsContract, props)
  const { tokens, color } = useTheme()
  const panels = Children.toArray(props.children)
  if (panels.length > 0 && panels.length !== p.tabs.length) {
    throw new Error(`<Tabs> has ${p.tabs.length} tabs and ${panels.length} panels; give one panel per tab, or none`)
  }
  const [selected, setSelected] = useState(p.defaultValue ?? p.tabs[0]!.id)
  const [widths, setWidths] = useState<Record<string, number>>({})
  const [rowWidth, setRowWidth] = useState<number | undefined>(undefined)
  // As on web: on a narrow row the current step takes the room the others give up,
  // and a step too narrow for its label shows only its marker (the label stays in its accessible name).
  const narrowRow = rowWidth !== undefined && rowWidth <= 480
  const index = p.tabs.findIndex((t) => t.id === selected)
  const label = tokens.text["label.md"]
  const arrow = tokens.space.sm
  const expressive = p.variant !== "line"
  const height = p.variant === "progress" ? tokens.controlSize[p.size === "sm" ? "md" : "lg"] : tokens.controlSize[p.size]

  const tabs = p.tabs.map((t, i) => {
    const isSelected = t.id === selected
    const Glyph = t.icon ? ICONS[t.icon] : null
    const Check = ICONS["check-circle"]
    const fg = t.isDisabled
      ? color.fg.disabled
      : p.variant === "progress" && isSelected
        ? color.fg["on-accent"]
        : isSelected || (p.variant === "progress" && t.isComplete)
          ? color.fg.default
          : color.fg.muted
    const iconSize = p.variant === "progress" ? tokens.iconSize.lg : expressive ? tokens.iconSize.md : tokens.iconSize.sm
    const weight = expressive ? { weight: "duotone" as const } : {}
    const marker =
      p.variant === "progress" && t.isComplete ? (
        <Check size={iconSize} color={isSelected ? fg : color.fg.success} weight="duotone" />
      ) : Glyph ? (
        <Glyph size={iconSize} color={fg} {...weight} />
      ) : p.variant === "progress" ? (
        <CounterMark value={i + 1} tone="surface" />
      ) : null
    const counterTone = p.variant === "line" || (p.variant === "index" && isSelected) ? "neutral" : "surface"
    const first = i === 0
    return (
      <Pressable
        key={t.id}
        role="tab"
        accessibilityLabel={spoken(t, i, p.variant)}
        accessibilityState={{ selected: isSelected, disabled: t.isDisabled }}
        disabled={t.isDisabled}
        onLayout={p.variant === "progress" ? (e) => setWidths((w) => ({ ...w, [t.id]: e.nativeEvent.layout.width })) : undefined}
        onPress={() => {
          if (isSelected) return
          setSelected(t.id)
          props.onChange?.(t.id)
        }}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: p.variant === "line" ? tokens.space["2xs"] : tokens.space.xs,
          height,
          ...(p.variant === "line" && {
            paddingHorizontal: tokens.space.sm,
            // The selected line sits over the list's line, so the spot shows one line.
            marginBottom: -tokens.borderWidth.default,
            borderBottomWidth: tokens.borderWidth.focus,
            borderBottomColor: isSelected && !t.isDisabled ? color.fg.default : "transparent",
          }),
          ...(p.variant === "index" && {
            paddingHorizontal: tokens.space.sm,
            borderRadius: tokens.radius.sm,
            borderWidth: tokens.borderWidth.default,
            borderColor: isSelected ? color.border.default : "transparent",
            backgroundColor: isSelected ? color.bg.surface : "transparent",
          }),
          ...(p.variant === "progress" && {
            flex: narrowRow && isSelected ? 3.5 : 1,
            minWidth: 0,
            paddingStart: first ? tokens.space.md : arrow + tokens.space.sm,
            paddingEnd: arrow + tokens.space.sm,
            ...(!first && { marginStart: tokens.space["3xs"] - arrow }),
            opacity: pressed && !isSelected ? 0.85 : 1,
          }),
        })}
      >
        {p.variant === "progress" && widths[t.id] !== undefined && (
          <Step
            width={widths[t.id]!}
            height={height}
            arrow={arrow}
            notched={!first}
            fill={isSelected && !t.isDisabled ? color.bg.accent : color.bg.neutral}
          />
        )}
        {marker}
        {!(p.variant === "progress" && !isSelected && widths[t.id] !== undefined && widths[t.id]! - (first ? tokens.space.md : arrow + tokens.space.sm) - arrow - tokens.space.sm < 72) && (
        <Text numberOfLines={1} style={{ ...label, fontWeight: label.fontWeight as "500", color: fg, flexShrink: 1 }}>
          {t.label}
        </Text>
        )}
        {t.count !== undefined && <CounterMark value={t.count} tone={counterTone} />}
      </Pressable>
    )
  })

  const list =
    p.variant === "line" ? (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
        <View
          testID="dna:TabList"
          role="tablist"
          accessibilityLabel={p.label}
          style={{ flexDirection: "row", borderBottomWidth: tokens.borderWidth.default, borderBottomColor: color.border.default }}
        >
          {tabs}
        </View>
      </ScrollView>
    ) : p.variant === "index" ? (
      // A tray wider than the screen scrolls instead of overflowing, as on web.
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, alignSelf: "flex-start", maxWidth: "100%" }}>
        <View
          testID="dna:TabList"
          role="tablist"
          accessibilityLabel={p.label}
          style={{ flexDirection: "row", padding: tokens.space["3xs"], gap: tokens.space["3xs"], borderRadius: tokens.radius.md, backgroundColor: color.bg.neutral }}
        >
          {tabs}
        </View>
      </ScrollView>
    ) : (
      <View
        testID="dna:TabList"
        role="tablist"
        accessibilityLabel={p.label}
        onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
        style={{ flexDirection: "row" }}
      >
        {tabs}
      </View>
    )

  return (
    <View testID="dna:Tabs" style={{ gap: tokens.space.md, minWidth: 0 }}>
      {list}
      {panels.length > 0 && (p.keepMounted ? panels.map((panel, i) => <View key={p.tabs[i]!.id} testID="dna:TabPanel" style={{ display: i === index ? "flex" : "none" }} accessibilityElementsHidden={i !== index} importantForAccessibility={i !== index ? "no-hide-descendants" : "auto"}>{panel}</View>) : <View testID="dna:TabPanel">{panels[index]}</View>)}
    </View>
  )
}

/** A step's arrow: its end points right and, after the first step, its start is notched. Same shape as the web's clip-path. */
function Step({ width, height, arrow, notched, fill }: { width: number; height: number; arrow: number; notched: boolean; fill: string }) {
  const mid = height / 2
  const points = [`0,0`, `${width - arrow},0`, `${width},${mid}`, `${width - arrow},${height}`, `0,${height}`, ...(notched ? [`${arrow},${mid}`] : [])].join(" ")
  return (
    <Svg testID="dna:Step" width={width} height={height} style={{ position: "absolute", left: 0, top: 0 }} pointerEvents="none">
      <Polygon points={points} fill={fill} />
    </Svg>
  )
}
