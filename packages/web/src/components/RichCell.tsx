import type { TableCellValue } from "@dna/contracts"
import { Avatar } from "./Avatar.tsx"
import { Icon } from "./Icon.tsx"
import { Image } from "./Image.tsx"

export type RichCellValue = Extract<TableCellValue, { kind: string }>
export function RichCell({ value }: { value: RichCellValue }) {
  return <span className="flex items-center gap-xs py-xs whitespace-normal" style={{ minWidth: "calc(var(--dna-size-control-lg) * 4)" }}>
    {value.kind === "person" ? <Avatar name={value.label} {...(value.src && { src: value.src })} size="sm" decorative /> : value.src ? <span className="size-control-sm shrink-0"><Image src={value.src} aspectRatio="square" decorative /></span> : <Icon name="file" />}
    <span className="flex flex-col min-w-none" style={{ overflowWrap: "anywhere" }}>
      <span>{value.label}</span>
      {value.description && <span data-rich-description="" className="text-label-sm text-fg-muted">{value.description}</span>}
    </span>
  </span>
}
