import { TabsContract, type InputPropsOf } from "@dna/contracts"
import { Children, type ReactNode } from "react"
import { Tab, TabList, TabPanel, Tabs as AriaTabs } from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { tv } from "../lib/tv.ts"
import { ICONS } from "./Icon.tsx"

export type TabsProps = InputPropsOf<typeof TabsContract> & { onChange?: (id: string) => void; children?: ReactNode }

const tab = tv({
  base: "tab motion-colors inline-flex items-center gap-2xs px-sm shrink-0 whitespace-nowrap cursor-default select-none font-text text-label-md",
  variants: { size: { sm: "h-control-sm", md: "h-control-md" } },
})

/** A row of tabs on one line under which the selected tab's panel shows. The selected tab is underlined. */
export function Tabs(props: TabsProps) {
  const p = parseProps(TabsContract, props)
  const panels = Children.toArray(props.children)
  if (panels.length > 0 && panels.length !== p.tabs.length) {
    throw new Error(`<Tabs> has ${p.tabs.length} tabs and ${panels.length} panels; give one panel per tab, or none`)
  }
  return (
    <AriaTabs
      className="flex flex-col gap-md min-w-none"
      {...defined({ defaultSelectedKey: p.defaultValue })}
      onSelectionChange={(key) => props.onChange?.(String(key))}
      data-dna="Tabs"
    >
      <TabList aria-label={p.label} className="tab-list flex overflow-x-auto">
        {p.tabs.map((t) => {
          const Glyph = t.icon ? ICONS[t.icon] : null
          return (
            <Tab key={t.id} id={t.id} isDisabled={t.isDisabled} className={tab({ size: p.size })}>
              {Glyph && <Glyph aria-hidden className="size-icon-sm" size="1em" />}
              {t.label}
              {t.count !== undefined && <span className="text-label-sm text-fg-muted tabular-nums">{t.count}</span>}
            </Tab>
          )
        })}
      </TabList>
      {panels.length > 0
        ? panels.map((panel, i) => (
            <TabPanel key={p.tabs[i]!.id} id={p.tabs[i]!.id} className="tab-panel min-w-none">
              {panel}
            </TabPanel>
          ))
        : // A bar without panels keeps empty, hidden ones, so each tab's aria-controls still points at something.
          p.tabs.map((t) => <TabPanel key={t.id} id={t.id} className="hidden" />)}
    </AriaTabs>
  )
}
