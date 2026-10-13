import { parseProps, SidebarContract, type InputPropsOf } from "@dna/contracts"
import { use, type ReactNode } from "react"
import { Text, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { NavLink } from "../lib/nav.tsx"
import { ShellContext } from "../lib/shell.ts"
import { useTheme } from "../theme.tsx"

export type SidebarProps = InputPropsOf<typeof SidebarContract> & {
  /** Pinned to the bottom: an account row, a help link or a button. */
  footer?: ReactNode
  /** Called instead of following an item's href, for in-app routing. */
  onNavigate?: (id: string) => void
}

/** An app's navigation down the side, as on @dna/web: groups of rows under small labels, the current one filled. */
export function Sidebar(props: SidebarProps) {
  const p = parseProps(SidebarContract, props)
  const { tokens, color } = useTheme()
  const shell = use(ShellContext)
  const label = tokens.text["label.sm"]
  return (
    <View testID="dna:Sidebar" role="navigation" accessibilityLabel={p.label} style={{ flexGrow: 1, gap: tokens.space.lg, padding: tokens.space.sm, minWidth: 0 }}>
      <EnclosedContext value>
        <View style={{ flexGrow: 1, gap: tokens.space.md }}>
          {p.groups.map((g, i) => (
            <View key={i} role="list" {...(g.label && { accessibilityLabel: g.label })} style={{ gap: tokens.space["3xs"] }}>
              {g.label && (
                <Text style={{ ...label, fontWeight: label.fontWeight as "400", color: color.fg.muted, paddingHorizontal: tokens.space.sm, paddingVertical: tokens.space["2xs"] }}>{g.label}</Text>
              )}
              {g.items.map((item) => (
                <NavLink key={item.id} item={item} isCurrent={item.id === p.current} look="row" onNavigate={props.onNavigate} onFollow={shell?.closeNav} />
              ))}
            </View>
          ))}
        </View>
        {props.footer && (
          <View style={{ gap: tokens.space["2xs"], paddingTop: tokens.space.sm, borderTopWidth: tokens.borderWidth.default, borderTopColor: color.border.default }}>{props.footer}</View>
        )}
      </EnclosedContext>
    </View>
  )
}
