import { describe, expect, it } from "vitest"
import { inlineText, parseInline, parseMarkdown, safeHref } from "../src/index.ts"

describe("parseMarkdown", () => {
  it("reads headings, paragraphs, rules and quotes", () => {
    const md = parseMarkdown("# Title\n\nFirst line\nsecond line\n\n---\n\n> Quoted\n> more")
    expect(md.map((b) => b.t)).toEqual(["h", "p", "hr", "quote"])
    expect(md[0]).toMatchObject({ t: "h", level: 1 })
    expect(md[1]).toMatchObject({ c: [{ t: "text", v: "First line" }, { t: "br" }, { t: "text", v: "second line" }] })
    expect(parseMarkdown("#### Deep")[0]).toMatchObject({ t: "h", level: 3 })
    expect(parseMarkdown("#hashtag")[0]).toMatchObject({ t: "p" })
  })

  it("reads bullet and numbered lists, nested and with lazy lines", () => {
    const [list] = parseMarkdown("1. One\n2. Two\n   - Sub a\n   - Sub b\n3. Three\ncontinued")
    expect(list).toMatchObject({ t: "list", ordered: true, start: 1 })
    if (list?.t !== "list") throw new Error("not a list")
    expect(list.items).toHaveLength(3)
    expect(list.items[1]?.[1]).toMatchObject({ t: "list", ordered: false })
    const third = list.items[2]?.[0]
    expect(third?.t === "p" && inlineText(third.c)).toBe("Three\ncontinued")
    const [bullets] = parseMarkdown("- a\n\n- b\n* c")
    expect(bullets).toMatchObject({ t: "list", ordered: false })
    expect(parseMarkdown("5) five")[0]).toMatchObject({ t: "list", start: 5 })
  })

  it("reads fenced code, open while it streams", () => {
    expect(parseMarkdown("```ts\nconst a = 1\n```")[0]).toEqual({ t: "code", lang: "ts", v: "const a = 1", open: false })
    expect(parseMarkdown("Text\n```\nhalf")[1]).toEqual({ t: "code", v: "half", open: true })
    expect(parseMarkdown("```\n# not a heading\n```")[0]).toMatchObject({ t: "code", v: "# not a heading" })
  })

  it("reads pipe tables with alignment", () => {
    const [table] = parseMarkdown("| A | B |\n| :-- | --: |\n| 1 | `x|y` |\n| 2 |")
    expect(table).toMatchObject({ t: "table", align: ["start", "end"] })
    if (table?.t !== "table") throw new Error("not a table")
    expect(table.rows).toHaveLength(2)
    expect(table.rows[0]?.[1]).toEqual([{ t: "code", v: "x|y" }])
    expect(table.rows[1]?.[1]).toEqual([])
  })

  it("never throws on odd input", () => {
    for (const s of ["", "\n\n", "**", "[", "[x](", "```", "> ", "- ", "|", "1.", "\\", "`", "_a", "***x***"]) expect(() => parseMarkdown(s)).not.toThrow()
  })
})

describe("parseInline", () => {
  it("reads bold, italic, code and escapes", () => {
    expect(parseInline("**bold** and *it* and `co*de*`")).toEqual([
      { t: "strong", c: [{ t: "text", v: "bold" }] },
      { t: "text", v: " and " },
      { t: "em", c: [{ t: "text", v: "it" }] },
      { t: "text", v: " and " },
      { t: "code", v: "co*de*" },
    ])
    expect(parseInline("snake_case_name and 2 * 3 * 4")).toEqual([{ t: "text", v: "snake_case_name and 2 * 3 * 4" }])
    expect(parseInline("\\*not\\*")).toEqual([{ t: "text", v: "*not*" }])
    expect(parseInline("**unclosed")).toEqual([{ t: "text", v: "**unclosed" }])
  })

  it("reads links and bare URLs, and drops unsafe ones to text", () => {
    expect(parseInline("[Kumo](https://kumo-ui.com \"title\")")).toEqual([{ t: "link", href: "https://kumo-ui.com", c: [{ t: "text", v: "Kumo" }] }])
    expect(parseInline("see https://example.com/a.")).toEqual([
      { t: "text", v: "see " },
      { t: "link", href: "https://example.com/a", c: [{ t: "text", v: "https://example.com/a" }] },
      { t: "text", v: "." },
    ])
    expect(parseInline("[x](javascript:alert(1))")).toEqual([{ t: "text", v: "x" }, { t: "text", v: ")" }])
    expect(safeHref("data:text/html,x")).toBeNull()
    expect(safeHref("docs/a.md")).toBe("docs/a.md")
  })

  it("reads citations, single and grouped", () => {
    expect(parseInline("True [1] and [2, 3].")).toEqual([
      { t: "text", v: "True " },
      { t: "cite", n: [1] },
      { t: "text", v: " and " },
      { t: "cite", n: [2, 3] },
      { t: "text", v: "." },
    ])
    expect(parseInline("[draft]")).toEqual([{ t: "text", v: "[draft]" }])
  })
})
