import { PageHeaderContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Children, useState, type ReactNode } from "react"
import { Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { Link } from "./Link.tsx"
import { Tabs } from "./Tabs.tsx"

export type PageHeaderProps = InputPropsOf<typeof PageHeaderContract> & {
  /** With sections: one panel per section, in order. */
  children?: ReactNode
  /** Badges, counters or status dots beside the title. */
  meta?: ReactNode
  /** The page's actions, primary last. */
  actions?: ReactNode
  onSectionChange?: (id: string) => void
  /** Called instead of opening the back link's href, for in-app navigation. */
  onBack?: () => void
}

/** Below this width the actions drop under the title, as on @dna/web (36rem). */
const NARROW = 576

/**
 * The top of a page, as on @dna/web: a back link, the title with its status, a line about the page and its
 * actions. With sections, line tabs sit under the header and the page body is their panels.
 */
export function PageHeader(props: PageHeaderProps) {
  const p = parseProps(PageHeaderContract, props)
  const { tokens, color } = useTheme()
  const [width, setWidth] = useState<number | undefined>(undefined)
  const t = (name: "label.sm" | "heading.lg" | "body.md") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  const panels = Children.toArray(props.children)
  if (!p.sections && panels.length > 0) throw new Error("<PageHeader> takes panels only with sections; put the page body after it")
  const narrow = width !== undefined && width < NARROW
  const first = p.defaultSection ?? p.sections?.find((s) => !s.isDisabled)?.id
  return (
    <View testID="dna:PageHeader" style={{ gap: tokens.space.md, minWidth: 0 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={{ gap: tokens.space.xs, minWidth: 0 }}>
        {p.back && <Link label={p.back.label} href={p.back.href} iconStart="arrow-left" style="label.md" {...(props.onBack && { onPress: props.onBack })} />}
        <View testID="dna:PageHeaderRow" style={{ flexDirection: narrow ? "column" : "row", alignItems: "flex-start", gap: tokens.space.md, minWidth: 0 }}>
          <View style={{ gap: tokens.space["2xs"], minWidth: 0, ...(narrow ? { alignSelf: "stretch" } : { flex: 1 }) }}>
            {p.eyebrow && <Text style={{ ...t("label.sm"), color: color.fg.muted }}>{p.eyebrow}</Text>}
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: tokens.space.xs }}>
              <Text role="heading" aria-level={p.level} style={{ ...t("heading.lg"), color: color.fg.default, flexShrink: 1 }}>
                {p.title}
              </Text>
              {props.meta && <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"] }}>{props.meta}</View>}
            </View>
            {p.description && <Text style={{ ...t("body.md"), color: color.fg.muted }}>{p.description}</Text>}
          </View>
          {props.actions && <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: tokens.space.xs }}>{props.actions}</View>}
        </View>
      </View>
      {p.sections && (
        <Tabs label="Sections" tabs={p.sections} {...(first !== undefined && { defaultValue: first })} {...(props.onSectionChange && { onChange: props.onSectionChange })}>
          {props.children}
        </Tabs>
      )}
    </View>
  )
}
