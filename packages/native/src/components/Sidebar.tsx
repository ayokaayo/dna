import { parseProps, SidebarContract, type InputPropsOf, type PropsOf } from "@dna/contracts"
import { use, useEffect, useState, type ReactNode } from "react"
import { Animated, Modal, Pressable, ScrollView, Text, View, type GestureResponderEvent } from "react-native"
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
  /** Where rememberAs keeps the state, such as AsyncStorage. Without it nothing is remembered. */
  storage?: SidebarStorage
}

/** The part of AsyncStorage (or any key-value store) the sidebar needs; sync or async both work. */
export interface SidebarStorage {
  getItem: (key: string) => Promise<string | null> | string | null
  setItem: (key: string, value: string) => Promise<void> | void
}

/** How long a rail label stays after a long press, as for Tooltip. */
const TIP_MS = 1500

type Row = PropsOf<typeof SidebarContract>["groups"][number]["items"][number]

/**
 * An app's navigation down the side, as on @dna/web: a header bar, an optional search, groups of rows,
 * sections that open along a guide line, and a bottom bar with the collapse button and quick actions.
 * Collapsed, it is a rail of icons; its width moves over duration.layout on the layout easing. Touch has no
 * hover, so there is no peek, and a long press on an icon shows its label beside the rail for a moment.
 */
export function Sidebar(props: SidebarProps) {
  const p = parseProps(SidebarContract, props)
  const { tokens, color } = useTheme()
  const shell = use(ShellContext)
  const [ownCollapsed, setOwnCollapsed] = useState(p.defaultCollapsed)
  const canCollapse = p.collapsible && !shell?.inDrawer
  const collapsed = canCollapse && (props.collapsed ?? ownCollapsed)
  const width = useLayoutWidth(shell?.inDrawer ? tokens.sidebarSize.md : collapsed ? tokens.sidebarSize.rail : tokens.sidebarSize.md)
  const storeKey = p.rememberAs && `dna.sidebar.${p.rememberAs}`
  const setCollapsed = (next: boolean) => {
    setOwnCollapsed(next)
    props.onCollapsedChange?.(next)
    if (storeKey) void Promise.resolve(props.storage?.setItem(storeKey, next ? "collapsed" : "expanded")).catch(() => {})
  }
  // The remembered state arrives after the first frame from async storage; until then it starts as defaultCollapsed.
  useEffect(() => {
    if (!storeKey || !props.storage) return
    let live = true
    void Promise.resolve(props.storage.getItem(storeKey))
      .then((v) => live && (v === "collapsed" || v === "expanded") && setOwnCollapsed(v === "collapsed"))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [storeKey, props.storage])
  const [tip, setTip] = useState<{ label: string; x: number; y: number } | null>(null)
  useEffect(() => {
    if (!tip) return
    const t = setTimeout(() => setTip(null), TIP_MS)
    return () => clearTimeout(t)
  }, [tip])
  // The label sits beside the pressed row, read from the press itself: the row starts at pageX - locationX.
  const showTip = (label: string, e: GestureResponderEvent) => {
    const { pageX, pageY, locationX, locationY } = e.nativeEvent
    setTip({ label, x: pageX - locationX + tokens.navSize.md + tokens.space.sm, y: pageY - locationY + tokens.navSize.md / 2 })
  }
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(p.groups.flatMap((g) => g.items.filter((i) => i.items && (i.defaultOpen || i.items.some((s) => s.id === p.current))).map((i) => i.id))),
  )
  useEffect(() => {
    const section = p.groups.flatMap(group => group.items).find(item => item.items?.some(child => child.id === p.current))
    if (section) setOpen(previous => previous.has(section.id) ? previous : new Set([...previous, section.id]))
  }, [p.current])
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
          {...(collapsed && { onLongPress: (e: GestureResponderEvent) => showTip(item.label, e) })}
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
          {...(collapsed && { onLongPress: (e: GestureResponderEvent) => showTip(item.label, e) })}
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
    <SidebarContext value={{ collapsed, expand: () => setCollapsed(false), tip: showTip }}>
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
      {/* A Modal, so the label is not clipped by the rail; a tap anywhere dismisses it. */}
      <Modal visible={tip !== null} transparent animationType="fade" onRequestClose={() => setTip(null)}>
        <Pressable accessible={false} style={{ flex: 1 }} onPress={() => setTip(null)}>
          {tip && (
            <View
              testID="dna:SidebarTip"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                position: "absolute",
                left: tip.x,
                top: tip.y - (small.lineHeight + tokens.space["3xs"] * 2) / 2,
                paddingHorizontal: tokens.space.xs,
                paddingVertical: tokens.space["3xs"],
                backgroundColor: color.bg.raised,
                borderWidth: tokens.borderWidth.default,
                borderColor: color.border.default,
                boxShadow: tokens.shadow.overlay,
              }}
            >
              <Text numberOfLines={1} style={{ ...small, fontWeight: small.fontWeight as "500", color: color.fg.default }}>
                {tip.label}
              </Text>
            </View>
          )}
        </Pressable>
      </Modal>
    </SidebarContext>
  )
}
