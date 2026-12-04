import { MarkdownContract, parseMarkdown, type InputPropsOf, type MdBlock, type MdInline, type PropsOf } from "@dna/contracts"
import { Fragment, useMemo, type ReactNode } from "react"
import { Link as AriaLink } from "react-aria-components"
import { parseProps } from "../lib/contract.ts"
import { Citation } from "./Citation.tsx"
import { CodeBlock } from "./CodeBlock.tsx"

export type MarkdownProps = InputPropsOf<typeof MarkdownContract> & {
  /** Drawn at the end of the last line, such as a streaming caret. */
  tail?: ReactNode
}

type Sources = PropsOf<typeof MarkdownContract>["sources"]

const ALIGN = { start: "text-start", center: "text-center", end: "text-end" } as const

/**
 * Markdown drawn with DNA's text styles. The text is parsed into a small tree (no HTML ever reaches the page),
 * then each block becomes its DNA piece: code a CodeBlock, citations a Citation linked to its source.
 */
export function Markdown(props: MarkdownProps) {
  const p = parseProps(MarkdownContract, props)
  const blocks = useMemo(() => parseMarkdown(p.text), [p.text])
  return (
    <div className={`markdown flex flex-col gap-sm min-w-none font-text break-words ${p.size === "sm" ? "text-body-sm" : "text-body-md"}`} data-dna="Markdown">
      <Blocks blocks={blocks} sources={p.sources} tail={props.tail} />
    </div>
  )
}

function Blocks({ blocks, sources, tail }: { blocks: MdBlock[]; sources: Sources; tail?: ReactNode }) {
  if (blocks.length === 0) return tail ? <p>{tail}</p> : null
  return (
    <>
      {blocks.map((b, i) => (
        <Block key={i} block={b} sources={sources} tail={i === blocks.length - 1 ? tail : undefined} />
      ))}
    </>
  )
}

function Block({ block: b, sources, tail }: { block: MdBlock; sources: Sources; tail?: ReactNode }) {
  switch (b.t) {
    case "p":
      return (
        <p>
          <Inline nodes={b.c} sources={sources} />
          {tail}
        </p>
      )
    case "h": {
      // Headings sit inside a turn of a conversation, so they start below the page's own: h3 to h5.
      const Tag = (["h3", "h4", "h5"] as const)[b.level - 1]!
      return (
        <Tag className={b.level === 3 ? "font-heading text-body-md" : "font-heading text-heading-sm"} data-md-heading="">
          <Inline nodes={b.c} sources={sources} />
          {tail}
        </Tag>
      )
    }
    case "list": {
      const List = b.ordered ? "ol" : "ul"
      return (
        <List className={`flex flex-col gap-2xs m-none ps-lg ${b.ordered ? "list-decimal" : "list-disc"}`} {...(b.ordered && b.start !== 1 && { start: b.start })}>
          {b.items.map((item, i) => (
            <li key={i} className="ps-2xs">
              <div className="flex flex-col gap-2xs min-w-none">
                <Blocks blocks={item} sources={sources} tail={i === b.items.length - 1 ? tail : undefined} />
              </div>
            </li>
          ))}
        </List>
      )
    }
    case "code":
      return (
        <>
          <CodeBlock code={b.v} {...(b.lang && { language: b.lang })} />
          {tail}
        </>
      )
    case "quote":
      return (
        <blockquote className="flex flex-col gap-sm m-none ps-sm rule-start text-fg-muted">
          <Blocks blocks={b.c} sources={sources} tail={tail} />
        </blockquote>
      )
    case "hr":
      return (
        <>
          <div role="separator" className="rule-top" />
          {tail}
        </>
      )
    case "table":
      return (
        <>
          <div className="code-scroll overflow-x-auto min-w-none" tabIndex={0} role="region" aria-label="Table">
            <table className="w-full border-collapse font-text text-body-sm">
              <thead>
                <tr>
                  {b.head.map((h, k) => (
                    <th key={k} className={`py-xs pe-md rule-bottom font-text text-label-md text-fg-muted ${ALIGN[b.align[k] ?? "start"]}`}>
                      <Inline nodes={h} sources={sources} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, k) => (
                      <td key={k} className={`py-xs pe-md rule-bottom align-top ${ALIGN[b.align[k] ?? "start"]}`}>
                        <Inline nodes={cell} sources={sources} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {tail}
        </>
      )
  }
}

function Inline({ nodes, sources }: { nodes: MdInline[]; sources: Sources }) {
  return (
    <>
      {nodes.map((n, i) => {
        switch (n.t) {
          case "text":
            return <Fragment key={i}>{n.v}</Fragment>
          case "br":
            return <br key={i} />
          case "strong":
            return (
              <strong key={i}>
                <Inline nodes={n.c} sources={sources} />
              </strong>
            )
          case "em":
            return (
              <em key={i}>
                <Inline nodes={n.c} sources={sources} />
              </em>
            )
          case "code":
            return (
              <code key={i} className="font-code text-code-md px-3xs rounded-sm bg-bg-neutral">
                {n.v}
              </code>
            )
          case "link":
            return (
              <AriaLink key={i} href={n.href} className="link">
                <span data-link-label="">
                  <Inline nodes={n.c} sources={sources} />
                </span>
              </AriaLink>
            )
          case "cite":
            return (
              <Fragment key={i}>
                {n.n.map((num) => {
                  const s = sources?.[num - 1]
                  return <Citation key={num} n={num} {...(s && { title: s.title, href: s.href })} />
                })}
              </Fragment>
            )
        }
      })}
    </>
  )
}
