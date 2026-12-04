import { TableContract, parseProps, type InputPropsOf, type TableCellValue } from "@dna/contracts"
import { useMemo, useState } from "react"
import { Pressable, Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { Badge } from "./Badge.tsx"
import { RichCell } from "./RichCell.tsx"
import { ICONS } from "./Icon.tsx"

export type TableProps = InputPropsOf<typeof TableContract> & {
  onSelectionChange?: (ids: string[]) => void
  onRowAction?: (id: string) => void
}

const sortKey = (v: TableCellValue | undefined): string | number => (v === undefined ? "" : typeof v === "object" ? v.label : v)
const spoken = (v: TableCellValue | undefined) => v && typeof v === "object" && "kind" in v && v.description ? `${v.label}, ${v.description}` : String(sortKey(v))

function compare(a: TableCellValue | undefined, b: TableCellValue | undefined): number {
  const x = sortKey(a)
  const y = sortKey(b)
  if (typeof x === "number" && typeof y === "number") return x - y
  return String(x).localeCompare(String(y), undefined, { numeric: true })
}

/**
 * Columns do not fit a phone, so each row is a block: the row header as its
 * title, then each other cell as its column header and value. Rows keep the
 * default sort; selecting a row toggles it, as the web table's boxes do.
 */
export function Table(props: TableProps) {
  const p = parseProps(TableContract, props)
  const { tokens, color } = useTheme()
  const t = (name: "label.md" | "label.sm" | "body.sm") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  const header = p.columns.find((c) => c.isRowHeader) ?? p.columns[0]!
  const rest = p.columns.filter((c) => c.id !== header.id)
  const [selected, setSelected] = useState<string[]>([])
  const rows = useMemo(() => {
    if (!p.defaultSort) return p.rows
    const by = p.defaultSort.column
    const sorted = [...p.rows].sort((a, b) => compare(a.cells[by], b.cells[by]))
    return p.defaultSort.direction === "descending" ? sorted.reverse() : sorted
  }, [p.rows, p.defaultSort])
  const selecting = p.selectionMode !== "none"
  const toggle = (id: string) => {
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : p.selectionMode === "single" ? [id] : [...selected, id]
    setSelected(next)
    props.onSelectionChange?.(next)
  }
  const gap = p.density === "compact" ? tokens.space["2xs"] : tokens.space.xs
  const line = { borderTopWidth: tokens.borderWidth.default, borderTopColor: color.border.default }
  const Check = ICONS.check
  return (
    <View
      testID="dna:Table"
      role="list"
      accessibilityLabel={p.label}
      style={{
        minWidth: 0,
        ...(p.boxed && {
          backgroundColor: color.bg.surface,
          borderWidth: tokens.borderWidth.default,
          borderColor: color.border.default,
          borderRadius: tokens.radius.md,
          overflow: "hidden" as const,
        }),
      }}
    >
      {rows.length === 0 && (
        <Text style={{ ...t("body.sm"), color: color.fg.muted, textAlign: "center", padding: tokens.space.lg }}>{p.emptyLabel}</Text>
      )}
      {rows.map((r, i) => {
        const isSelected = selected.includes(r.id)
        const fg = r.isDisabled ? color.fg.disabled : color.fg.default
        const muted = r.isDisabled ? color.fg.disabled : color.fg.muted
        const label = [spoken(r.cells[header.id]), ...rest.map((c) => `${c.header} ${spoken(r.cells[c.id])}`)].join(", ")
        const body = (bg: string) => (
          <View style={{ flexDirection: "row", gap: tokens.space.sm, padding: tokens.space.md, backgroundColor: bg, ...(i > 0 && p.lines !== "none" && line) }}>
            {selecting && (
              <View
                style={{
                  width: tokens.iconSize.lg,
                  height: tokens.iconSize.lg,
                  borderRadius: tokens.radius.sm,
                  borderWidth: tokens.borderWidth.default,
                  borderColor: r.isDisabled ? color.border.default : isSelected ? color.bg["accent"] : color.border.control,
                  backgroundColor: r.isDisabled ? color.bg.neutral : isSelected ? color.bg["accent"] : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {isSelected && <Check size={tokens.iconSize.sm} color={color.fg["on-accent"]} weight="bold" />}
              </View>
            )}
            <View style={{ flex: 1, gap, minWidth: 0 }}>
              {(() => {
                const value = r.cells[header.id]
                return value && typeof value === "object" && "kind" in value ? <RichCell value={value} disabled={r.isDisabled} /> : <Text style={{ ...t("label.md"), color: fg }}>{spoken(value)}</Text>
              })()}
              {rest.map((c) => {
                const v = r.cells[c.id]
                return (
                  <View key={c.id} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: tokens.space.sm }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"] }}>
                      {c.icon && (() => {
                        const Glyph = ICONS[c.icon]
                        return <Glyph size={tokens.iconSize.sm} color={muted} />
                      })()}
                      <Text style={{ ...t("label.sm"), color: muted }}>{c.header}</Text>
                    </View>
                    {v !== undefined && typeof v === "object" ? (
                      "kind" in v ? <RichCell value={v} disabled={r.isDisabled} /> : <Badge label={v.label} tone={v.tone} {...(v.icon ? { iconStart: v.icon } : {})} />
                    ) : (
                      <Text style={{ ...t("body.sm"), color: fg, ...(c.kind === "number" && { fontVariant: ["tabular-nums" as const] }) }}>
                        {typeof v === "number" && c.kind === "number" ? v.toLocaleString(undefined, { maximumFractionDigits: 2 }) : (v ?? "")}
                      </Text>
                    )}
                  </View>
                )
              })}
            </View>
          </View>
        )
        if (!selecting && !props.onRowAction) {
          return (
            <View key={r.id} role="listitem" accessible accessibilityLabel={label}>
              {body("transparent")}
            </View>
          )
        }
        return (
          <Pressable
            key={r.id}
            role={selecting ? "checkbox" : "button"}
            accessibilityLabel={label}
            accessibilityState={{ disabled: r.isDisabled, ...(selecting && { checked: isSelected }) }}
            disabled={r.isDisabled}
            onPress={() => (selecting ? toggle(r.id) : props.onRowAction?.(r.id))}
          >
            {({ pressed }: { pressed: boolean }) => body(isSelected || pressed ? color.bg["neutral-hover"] : "transparent")}
          </Pressable>
        )
      })}
    </View>
  )
}
