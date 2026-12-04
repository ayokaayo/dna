import { MarkdownContract, parseMarkdown, parseProps, type InputPropsOf, type MdBlock, type MdInline, type PropsOf } from "@dna/contracts"
import { Fragment, useMemo, type ReactNode } from "react"
import { Linking, ScrollView, Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { Citation } from "./Citation.tsx"
import { CodeBlock } from "./CodeBlock.tsx"

export type MarkdownProps = InputPropsOf<typeof MarkdownContract> & {
  /** Drawn at the end of the last line, such as a streaming caret. */
  tail?: ReactNode
  /** The text colour; quiet places such as reasoning pass the muted one. */
  color?: string
}

type Sources = PropsOf<typeof MarkdownContract>["sources"]
type Ctx = { sources: Sources; fg: string; size: "md" | "sm" }

const hasScheme = (href: string) => /^[a-z][a-z0-9+.-]*:/i.test(href)

/** Markdown drawn with DNA's text styles, as on @dna/web: the same parser, each block its DNA piece. */
export function Markdown(props: MarkdownProps) {
  const p = parseProps(MarkdownContract, props)
  const { tokens, color } = useTheme()
  const blocks = useMemo(() => parseMarkdown(p.text), [p.text])
  const ctx: Ctx = { sources: p.sources, fg: props.color ?? color.fg.default, size: p.size }
  return (
    <View testID="dna:Markdown" style={{ gap: tokens.space.sm, minWidth: 0 }}>
      <Blocks blocks={blocks} ctx={ctx} tail={props.tail} />
    </View>
  )
}

function Blocks({ blocks, ctx, tail }: { blocks: MdBlock[]; ctx: Ctx; tail?: ReactNode }) {
  const body = useBody(ctx)
  if (blocks.length === 0) return tail ? <Text style={body}>{tail}</Text> : null
  return (
    <>
      {blocks.map((b, i) => (
        <Block key={i} block={b} ctx={ctx} tail={i === blocks.length - 1 ? tail : undefined} />
      ))}
    </>
  )
}

function useBody(ctx: Ctx) {
  const { tokens } = useTheme()
  const t = tokens.text[ctx.size === "sm" ? "body.sm" : "body.md"]
  return { ...t, fontWeight: t.fontWeight as "400", color: ctx.fg }
}

function Block({ block: b, ctx, tail }: { block: MdBlock; ctx: Ctx; tail?: ReactNode }) {
  const { tokens, color } = useTheme()
  const body = useBody(ctx)
  switch (b.t) {
    case "p":
      return (
        <Text selectable style={body}>
          <Inline nodes={b.c} ctx={ctx} />
          {tail}
        </Text>
      )
    case "h": {
      const t = b.level === 3 ? { ...tokens.text["body.md"], fontFamily: tokens.text["heading.sm"].fontFamily } : tokens.text["heading.sm"]
      return (
        <Text role="heading" style={{ ...t, fontWeight: t.fontWeight as "500", color: ctx.fg, marginTop: tokens.space.xs }}>
          <Inline nodes={b.c} ctx={ctx} />
          {tail}
        </Text>
      )
    }
    case "list":
      return (
        <View role="list" style={{ gap: tokens.space["2xs"] }}>
          {b.items.map((item, i) => (
            <View key={i} role="listitem" style={{ flexDirection: "row", gap: tokens.space.xs }}>
              <Text aria-hidden style={{ ...body, color: color.fg.muted, minWidth: body.fontSize * 1.6, textAlign: "right", fontVariant: ["tabular-nums"] }}>
                {b.ordered ? `${b.start + i}.` : "•"}
              </Text>
              <View style={{ flex: 1, gap: tokens.space["2xs"], minWidth: 0 }}>
                <Blocks blocks={item} ctx={ctx} tail={i === b.items.length - 1 ? tail : undefined} />
              </View>
            </View>
          ))}
        </View>
      )
    case "code":
      return (
        <>
          <CodeBlock code={b.v} {...(b.lang && { language: b.lang })} />
          {tail && <Text style={body}>{tail}</Text>}
        </>
      )
    case "quote":
      return (
        <View style={{ gap: tokens.space.sm, paddingLeft: tokens.space.sm, borderLeftWidth: tokens.borderWidth.default, borderLeftColor: color.border.default }}>
          <Blocks blocks={b.c} ctx={{ ...ctx, fg: color.fg.muted }} tail={tail} />
        </View>
      )
    case "hr":
      return (
        <>
          <View role="separator" style={{ height: tokens.borderWidth.default, backgroundColor: color.border.default }} />
          {tail && <Text style={body}>{tail}</Text>}
        </>
      )
    case "table": {
      const label = tokens.text["label.md"]
      const cell = { minWidth: 120, paddingVertical: tokens.space.xs, paddingRight: tokens.space.md, borderBottomWidth: tokens.borderWidth.default, borderBottomColor: color.border.default }
      const sm = { ...tokens.text["body.sm"], fontWeight: tokens.text["body.sm"].fontWeight as "400", color: ctx.fg }
      const align = (k: number) => ({ start: "left", center: "center", end: "right" } as const)[b.align[k] ?? "start"]
      return (
        <>
          <ScrollView horizontal>
            <View>
              <View style={{ flexDirection: "row" }}>
                {b.head.map((h, k) => (
                  <View key={k} style={cell}>
                    <Text style={{ ...label, fontWeight: label.fontWeight as "400", color: color.fg.muted, textAlign: align(k) }}>
                      <Inline nodes={h} ctx={ctx} />
                    </Text>
                  </View>
                ))}
              </View>
              {b.rows.map((row, r) => (
                <View key={r} style={{ flexDirection: "row" }}>
                  {row.map((c, k) => (
                    <View key={k} style={cell}>
                      <Text selectable style={{ ...sm, textAlign: align(k) }}>
                        <Inline nodes={c} ctx={ctx} />
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>
          {tail && <Text style={body}>{tail}</Text>}
        </>
      )
    }
  }
}

function Inline({ nodes, ctx }: { nodes: MdInline[]; ctx: Ctx }) {
  const { tokens, color } = useTheme()
  const code = tokens.text["code.md"]
  return (
    <>
      {nodes.map((n, i) => {
        switch (n.t) {
          case "text":
            return <Fragment key={i}>{n.v}</Fragment>
          case "br":
            return <Fragment key={i}>{"\n"}</Fragment>
          case "strong":
            return (
              <Text key={i} style={{ fontWeight: tokens.text["heading.sm"].fontWeight as "500" }}>
                <Inline nodes={n.c} ctx={ctx} />
              </Text>
            )
          case "em":
            return (
              <Text key={i} style={{ fontStyle: "italic" }}>
                <Inline nodes={n.c} ctx={ctx} />
              </Text>
            )
          case "code":
            return (
              <Text key={i} style={{ fontFamily: code.fontFamily, fontSize: code.fontSize, backgroundColor: color.bg.neutral }}>
                {n.v}
              </Text>
            )
          case "link": {
            const href = n.href
            return (
              <Text
                key={i}
                role="link"
                onPress={() => {
                  if (hasScheme(href)) void Linking.openURL(href)
                }}
                style={{ textDecorationLine: "underline", textDecorationColor: color.border.control }}
              >
                <Inline nodes={n.c} ctx={ctx} />
              </Text>
            )
          }
          case "cite":
            return (
              <Fragment key={i}>
                {n.n.map((num) => {
                  const s = ctx.sources?.[num - 1]
                  return (
                    <Fragment key={num}>
                      {" "}
                      <Citation n={num} {...(s && { title: s.title, href: s.href })} />
                    </Fragment>
                  )
                })}
              </Fragment>
            )
        }
      })}
    </>
  )
}
