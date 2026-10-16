import { parseProps, TopNavContract, type InputPropsOf } from "@dna/contracts"
import { use, useState, type ReactNode } from "react"
import { Pressable, ScrollView, Text, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { follow } from "../lib/href.ts"
import { NavLink } from "../lib/nav.tsx"
import { AssistantContext, ShellContext } from "../lib/shell.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"

export type TopNavProps = InputPropsOf<typeof TopNavContract> & {
  /** At the end of the bar: icon buttons, a menu, an avatar. */
  actions?: ReactNode
  /** Called instead of following an item's href, for in-app routing. */
  onNavigate?: (id: string) => void
  /** Called instead of following the brand's href. */
  onHome?: () => void
}

/**
 * The bar across the top of an app, as on @dna/web. Below the medium size class the links move to a second
 * row that scrolls sideways; inside a narrow AppShell with a sidebar, a Menu button opens the drawer; with an assistant, the
 * Assistant toggle leads the actions.
 */
export function TopNav(props: TopNavProps) {
  const p = parseProps(TopNavContract, props)
  const { tokens, color } = useTheme()
  const shell = use(ShellContext)
  const assistant = use(AssistantContext)
  const Mark = ICONS.chat
  const BrandIcon = p.brand?.icon ? ICONS[p.brand.icon] : null
  const label = tokens.text["label.md"]
  const [width, setWidth] = useState<number | undefined>(undefined)
  const narrow = width !== undefined && width < tokens.breakpoint.medium
  const brand = tokens.text["heading.sm"]
  const body = tokens.text["body.md"]
  const links = p.items.map((item) => <NavLink key={item.id} item={item} isCurrent={item.id === p.current} look="tab" onNavigate={props.onNavigate} />)
  return (
    <View
      testID="dna:TopNav"
      role="navigation"
      accessibilityLabel={p.label}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ backgroundColor: color.bg.surface, borderBottomWidth: tokens.borderWidth.default, borderBottomColor: color.border.default, paddingHorizontal: tokens.space.md }}
    >
      <EnclosedContext value>
        <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.md, minHeight: tokens.barSize.md - tokens.borderWidth.default }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.xs, flexShrink: 1 }}>
            {shell?.narrow && <Button label="Open navigation" hideLabel iconStart="menu" variant="tertiary" onPress={shell.openNav} />}
            {p.brand && (
              <Pressable role="link" accessibilityLabel={p.brand.name} onPress={() => follow(p.brand!.href, props.onHome)} style={{ flexShrink: 1, flexDirection: "row", alignItems: "center", gap: tokens.space.xs }}>
                {BrandIcon && <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><BrandIcon size={tokens.iconSize.lg} color={color.fg.default} /></View>}
                <Text numberOfLines={1} style={{ ...brand, fontWeight: brand.fontWeight as "400", color: color.fg.default }}>
                  {p.brand.name}
                </Text>
              </Pressable>
            )}
            {p.title && (
              <Text numberOfLines={1} style={{ ...body, fontWeight: body.fontWeight as "400", color: color.fg.default, flexShrink: 1 }}>
                {p.title}
              </Text>
            )}
          </View>
          <View style={{ flex: 1, flexDirection: "row" }}>{!narrow && links}</View>
          {(props.actions || assistant) && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"] }}>
              {assistant && (
                <Pressable
                  accessibilityRole="togglebutton"
                  accessibilityLabel="Assistant"
                  accessibilityState={{ checked: assistant.open }}
                  onPress={() => assistant.setOpen(!assistant.open)}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: tokens.space.xs,
                    height: tokens.controlSize.md,
                    paddingHorizontal: tokens.space.md,
                    borderRadius: tokens.radius.md,
                    backgroundColor: assistant.open || pressed ? color.bg.neutral : "transparent",
                  })}
                >
                  <Mark size={tokens.iconSize.md} color={color.fg.default} />
                  <Text style={{ ...label, fontWeight: label.fontWeight as "400", color: color.fg.default }}>Assistant</Text>
                </Pressable>
              )}
              {props.actions}
            </View>
          )}
        </View>
        {narrow && links.length > 0 && (
          <ScrollView testID="dna:TopNavItems" horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -tokens.space.md }} contentContainerStyle={{ paddingHorizontal: tokens.space.xs }}>
            {links}
          </ScrollView>
        )}
      </EnclosedContext>
    </View>
  )
}
