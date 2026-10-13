import { parseProps, SidebarContract, type InputPropsOf, type PropsOf } from "@dna/contracts"
import { use, useState, type ReactNode } from "react"
import { Animated, Pressable, ScrollView, Text, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useLayoutWidth } from "../lib/motion.ts"
import { NavFace, NavLink, NavRow, navName } from "../lib/nav.tsx"
import { ShellContext, SidebarContext } from "../lib/shell.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"
import { ICONS } from "./Icon.tsx"

export type SidebarProps = InputPropsOf<typeof SidebarContract> & {
  /** The bar at the top: the account or workspace switcher. */
  header?: ReactNode
  /** A SearchBar above the groups. */
  search?: ReactNode
  /** Quick actions and short status in the bottom bar, beside the collapse button. */
  footer?: ReactNode
  /** Called instead of following an item's href, for in-app routing. */
  onNavigate?: (id: string) => void
  /** Controlled collapsed state. */
  collapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
}

type Row = PropsOf<typeof SidebarContract>["groups"][number]["items"][number]

/**
 * An app's navigation down the side, as on @dna/web: a header bar, an optional search, groups of rows,
 * sections that open along a guide line, and a bottom bar with the collapse button and quick actions.
 * Collapsed, it is a rail of icons; its width moves over duration.layout on the layout easing. Touch has no
 * hover, so there is no peek and no tooltip: each icon keeps its label as its accessible name.
 */
export function Sidebar(props: SidebarProps) {
  const p = parseProps(SidebarContract, props)
  const { tokens, color } = useTheme()
  const shell = use(ShellContext)
  const [ownCollapsed, setOwnCollapsed] = useState(p.defaultCollapsed)
  const canCollapse = p.collapsible && !shell?.inDrawer
  const collapsed = canCollapse && (props.collapsed ?? ownCollapsed)
  const width = useLayoutWidth(shell?.inDrawer ? tokens.sidebarSize.md : collapsed ? tokens.sidebarSize.rail : tokens.sidebarSize.md)
  const setCollapsed = (next: boolean) => {
    setOwnCollapsed(next)
    props.onCollapsedChange?.(next)
  }
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(p.groups.flatMap((g) => g.items.filter((i) => i.items && (i.defaultOpen || i.items.some((s) => s.id === p.current))).map((i) => i.id))),
  )
  const toggle = (section: string) => setOpen((o) => (o.has(section) ? new Set([...o].filter((x) => x !== section)) : new Set([...o, section])))
  const pad = (tokens.sidebarSize.rail - tokens.borderWidth.default - tokens.navSize.md) / 2
  const rowPad = (tokens.navSize.md - tokens.iconSize.md) / 2
  const small = tokens.text["label.sm"]
  const Chevron = ICONS["chevron-right"]

  const renderRow = (item: Row) => {
    if (!item.items) {
      return (
        <NavLink
          item={{ ...item, href: item.href! }}
          isCurrent={item.id === p.current}
          look="row"
          bare={collapsed}
          onNavigate={props.onNavigate}
          onFollow={shell?.closeNav}
        />
      )
    }
    const isOpen = open.has(item.id) && !collapsed
    return (
      <>
        <Pressable
          role="button"
          accessibilityLabel={navName(item)}
          accessibilityState={{ expanded: isOpen, disabled: item.isDisabled }}
          disabled={item.isDisabled}
          onPress={() => {
            if (collapsed) {
              setCollapsed(false)
              setOpen((o) => new Set([...o, item.id]))
            } else toggle(item.id)
          }}
        >
          {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
            <NavRow look="row" filled={pressed || hovered === true}>
              <NavFace
                item={item}
                filled={pressed || hovered === true}
                bare={collapsed}
                end={<View style={{ opacity: 0.4, transform: [{ rotate: isOpen ? "90deg" : "0deg" }] }}><Chevron size={tokens.iconSize.sm} color={color.fg.default} weight="bold" /></View>}
              />
            </NavRow>
          )}
        </Pressable>
        {isOpen && (
          <View style={{ paddingLeft: tokens.iconSize.md + tokens.space.sm, gap: 1 }}>
            {/* The guide line runs under the section's icon. */}
            <View style={{ position: "absolute", top: 1, bottom: 1, left: rowPad + tokens.iconSize.md / 2, width: tokens.borderWidth.default, backgroundColor: color.border.default }} />
            {item.items.map((sub) => (
              <NavLink key={sub.id} item={sub} isCurrent={sub.id === p.current} look="row" onNavigate={props.onNavigate} onFollow={shell?.closeNav} />
            ))}
          </View>
        )}
      </>
    )
  }

  return (
    <SidebarContext value={{ collapsed, expand: () => setCollapsed(false) }}>
      <Animated.View
        testID="dna:Sidebar"
        role="navigation"
        accessibilityLabel={p.label}
        style={{ width, flexGrow: 1, overflow: "hidden", backgroundColor: color.bg.surface, borderRightWidth: shell?.inDrawer ? 0 : tokens.borderWidth.default, borderRightColor: color.border.default }}
      >
        <EnclosedContext value>
          {props.header && (
            <View style={{ height: tokens.barSize.md, flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"], paddingHorizontal: tokens.space.sm, borderBottomWidth: tokens.borderWidth.default, borderBottomColor: color.border.default, opacity: collapsed ? 0 : 1 }}>
              {props.header}
            </View>
          )}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: pad, paddingVertical: tokens.space.sm }}>
            {props.search && <View style={{ paddingBottom: tokens.space.xs }}>{props.search}</View>}
            {p.groups.map((g, i) => (
              <View key={i} role="list" {...(g.label && { accessibilityLabel: g.label })} style={{ gap: 1 }}>
                {g.label ? (
                  collapsed ? (
                    i > 0 && <View style={{ marginVertical: tokens.space.sm, height: tokens.borderWidth.default, backgroundColor: color.border.default }} />
                  ) : (
                    <Text style={{ ...small, fontWeight: small.fontWeight as "400", color: color.fg.muted, paddingHorizontal: rowPad, marginTop: tokens.space.md, marginBottom: tokens.space.xs }}>{g.label}</Text>
                  )
                ) : (
                  i > 0 && <View style={{ height: tokens.space.sm }} />
                )}
                {g.items.map((item) => (
                  <View key={item.id}>{renderRow(item)}</View>
                ))}
              </View>
            ))}
          </ScrollView>
          {(canCollapse || props.footer) && (
            <View
              style={{
                height: tokens.barSize.sm,
                flexDirection: "row",
                alignItems: "center",
                gap: tokens.space.xs,
                paddingHorizontal: (tokens.sidebarSize.rail - tokens.borderWidth.default - tokens.controlSize.md) / 2,
                borderTopWidth: tokens.borderWidth.default,
                borderTopColor: color.border.default,
              }}
            >
              {canCollapse && <Button label={collapsed ? "Expand sidebar" : "Collapse sidebar"} hideLabel iconStart="sidebar" variant="tertiary" onPress={() => setCollapsed(!collapsed)} />}
              {props.footer && !collapsed && <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: tokens.space.xs }}>{props.footer}</View>}
            </View>
          )}
        </EnclosedContext>
      </Animated.View>
    </SidebarContext>
  )
}
