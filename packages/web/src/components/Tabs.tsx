import { TabsContract, type InputPropsOf, type PropsOf } from "@dna/contracts"
import { Children, type ReactNode } from "react"
import { Tab, TabList, TabPanel, Tabs as AriaTabs } from "react-aria-components"
import { defined, parseProps } from "../lib/contract.ts"
import { tv } from "../lib/tv.ts"
import { CounterMark } from "./Counter.tsx"
import { ICONS } from "./Icon.tsx"

export type TabsProps = InputPropsOf<typeof TabsContract> & { onChange?: (id: string) => void; children?: ReactNode }
type Parsed = PropsOf<typeof TabsContract>
type TabItem = Parsed["tabs"][number]

const list = tv({
  base: "flex min-w-none",
  variants: {
    variant: {
      /** One quiet line along the bottom, covered under the selected tab. */
      line: "tab-list overflow-x-auto",
      /** Steps fill the row and interlock, each pointing at the next. */
      progress: "step-list w-full",
      /** A tray holding the tabs. */
      index: "self-start max-w-full overflow-x-auto p-3xs gap-3xs bg-bg-neutral rounded-md",
    },
  },
})

const tab = tv({
  base: "motion-colors inline-flex items-center shrink-0 whitespace-nowrap cursor-default select-none font-text text-label-md",
  variants: {
    variant: {
      line: "tab gap-2xs px-sm",
      progress: "step flex-1 min-w-none gap-xs",
      index: "index-tab gap-xs px-sm rounded-sm",
    },
    size: { sm: "", md: "" },
  },
  compoundVariants: [
    { variant: ["line", "index"], size: "sm", class: "h-control-sm" },
    { variant: ["line", "index"], size: "md", class: "h-control-md" },
    { variant: "progress", size: "sm", class: "h-control-md" },
    { variant: "progress", size: "md", class: "h-control-lg" },
  ],
})

/** What a tab shows: its marker (icon, step number or check), its label and its count. */
function Face({ t, index, variant, isSelected }: { t: TabItem; index: number; variant: Parsed["variant"]; isSelected: boolean }) {
  const expressive = variant !== "line"
  const Glyph = t.icon ? ICONS[t.icon] : null
  // On a grey fill (a step, the tray) the counter is a white circle; on a white tab it is grey.
  const counterTone = variant === "line" || (variant === "index" && isSelected) ? "neutral" : "surface"
  let marker: ReactNode = Glyph && <Glyph aria-hidden className={expressive ? "size-icon-md" : "size-icon-sm"} {...(expressive && { weight: "duotone" as const })} size="1em" />
  if (variant === "progress") {
    const Check = ICONS["check-circle"]
    marker = t.isComplete ? (
      <Check aria-hidden className={`size-icon-lg ${isSelected ? "" : "text-fg-success"}`} weight="duotone" size="1em" />
    ) : (
      (Glyph && <Glyph aria-hidden className="size-icon-lg" weight="duotone" size="1em" />) ?? <CounterMark value={index + 1} tone="surface" />
    )
  }
  return (
    <>
      {marker}
      <span className={variant === "progress" ? "step-label truncate" : undefined}>{t.label}</span>
      {variant === "progress" && <span className="sr-only">{`, step ${index + 1}${t.isComplete ? ", done" : ""}`}</span>}
      {t.count !== undefined && (
        <>
          <CounterMark value={t.count} tone={counterTone} />
          <span className="sr-only">{`, ${t.count}`}</span>
        </>
      )}
    </>
  )
}

/**
 * Tabs in three styles. line: underlined. progress: arrow-shaped steps that fill the row. index: a tray where
 * only the selected tab is boxed. progress and index draw their icons duotone, for a more expressive mark.
 */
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
      data-variant={p.variant}
    >
      <TabList aria-label={p.label} className={list({ variant: p.variant })}>
        {p.tabs.map((t, i) => (
          <Tab key={t.id} id={t.id} isDisabled={t.isDisabled} className={tab({ variant: p.variant, size: p.size })} {...(t.isComplete && { "data-complete": "" })}>
            {({ isSelected }) => <Face t={t} index={i} variant={p.variant} isSelected={isSelected} />}
          </Tab>
        ))}
      </TabList>
      {panels.length > 0
        ? panels.map((panel, i) => (
            <TabPanel key={p.tabs[i]!.id} id={p.tabs[i]!.id} shouldForceMount={p.keepMounted} className={({ isInert }) => `tab-panel min-w-none${isInert ? " hidden" : ""}`}>
              {panel}
            </TabPanel>
          ))
        : // A bar without panels keeps empty, hidden ones, so each tab's aria-controls still points at something.
          p.tabs.map((t) => <TabPanel key={t.id} id={t.id} className="hidden" />)}
    </AriaTabs>
  )
}
