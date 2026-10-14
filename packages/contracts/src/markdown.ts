/**
 * The Markdown an agent writes, parsed once into a small tree that every renderer draws with DNA's own text styles.
 *
 * It covers what chat answers use: paragraphs, three heading levels, bullet and numbered lists (nested), fenced
 * code, quotes, rules and pipe tables; inside a line, bold, italic, inline code, links, bare URLs and numbered
 * citations like [1] or [1, 3]. There is no raw HTML: anything else stays as the text it is. A single line break
 * is kept as a break, as chat answers expect.
 *
 * It never throws and tolerates half-written input, so a streaming answer can be parsed on every token: an
 * unclosed code fence is code so far, an unclosed ** is just two asterisks.
 */

export type MdInline =
  | { t: "text"; v: string }
  | { t: "strong"; c: MdInline[] }
  | { t: "em"; c: MdInline[] }
  | { t: "code"; v: string }
  /** href is checked: only web, mail, phone, relative and #anchor links survive; anything else is text. */
  | { t: "link"; href: string; c: MdInline[] }
  /** One or more source numbers, as written: [2] or [1, 3]. */
  | { t: "cite"; n: number[] }
  | { t: "br" }

export type MdAlign = "start" | "center" | "end" | null

export type MdBlock =
  | { t: "p"; c: MdInline[] }
  | { t: "h"; level: 1 | 2 | 3; c: MdInline[] }
  /** Each item is its own blocks: its text, and any list nested under it. */
  | { t: "list"; ordered: boolean; start: number; items: MdBlock[][] }
  /** open: the closing fence has not arrived yet (still streaming). */
  | { t: "code"; lang?: string; v: string; open: boolean }
  | { t: "quote"; c: MdBlock[] }
  | { t: "hr" }
  | { t: "table"; align: MdAlign[]; head: MdInline[][]; rows: MdInline[][][] }

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)/
const HEADING = /^ {0,3}(#{1,6})(?:\s+(.*?))?\s*#*\s*$/
const RULE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/
const QUOTE = /^ {0,3}>\s?/
const ITEM = /^( *)([-*+]|\d{1,9}[.)])(?:\s+(.*))?$/
const TABLE_DELIMITER = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/

const blank = (line: string) => line.trim() === ""

/** Does this line start a block other than a paragraph, so a paragraph above it ends? */
function startsBlock(line: string, next: string | undefined): boolean {
  if (FENCE.test(line) || RULE.test(line) || QUOTE.test(line)) return true
  if (HEADING.test(line) && /^ {0,3}#{1,6}(\s|$)/.test(line)) return true
  const item = ITEM.exec(line)
  if (item && (item[1] ?? "").length < 4 && item[3] !== undefined) return true
  return isTableStart(line, next)
}

function isTableStart(line: string, next: string | undefined): boolean {
  return line.includes("|") && next !== undefined && next.includes("-") && TABLE_DELIMITER.test(next)
}

export function parseMarkdown(text: string): MdBlock[] {
  return parseBlocks(text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n"))
}

function parseBlocks(lines: string[]): MdBlock[] {
  const blocks: MdBlock[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i] ?? ""
    if (blank(line)) {
      i++
      continue
    }

    const fence = FENCE.exec(line)
    if (fence) {
      const mark = fence[1] ?? "```"
      const lang = fence[2] || undefined
      const body: string[] = []
      i++
      let open = true
      while (i < lines.length) {
        const l = lines[i] ?? ""
        if (new RegExp(`^ {0,3}${mark[0] === "`" ? "`" : "~"}{${mark.length},}\\s*$`).test(l)) {
          open = false
          i++
          break
        }
        body.push(l)
        i++
      }
      blocks.push({ t: "code", ...(lang && { lang }), v: body.join("\n"), open })
      continue
    }

    const heading = HEADING.exec(line)
    if (heading && /^ {0,3}#{1,6}(\s|$)/.test(line)) {
      const level = Math.min((heading[1] ?? "#").length, 3) as 1 | 2 | 3
      blocks.push({ t: "h", level, c: parseInline(heading[2] ?? "") })
      i++
      continue
    }

    if (RULE.test(line)) {
      blocks.push({ t: "hr" })
      i++
      continue
    }

    if (QUOTE.test(line)) {
      const body: string[] = []
      while (i < lines.length && QUOTE.test(lines[i] ?? "")) {
        body.push((lines[i] ?? "").replace(QUOTE, ""))
        i++
      }
      blocks.push({ t: "quote", c: parseBlocks(body) })
      continue
    }

    const item = ITEM.exec(line)
    if (item && (item[1] ?? "").length < 4 && item[3] !== undefined) {
      const [list, next] = parseList(lines, i)
      blocks.push(list)
      i = next
      continue
    }

    if (isTableStart(line, lines[i + 1])) {
      const [table, next] = parseTable(lines, i)
      blocks.push(table)
      i = next
      continue
    }

    const para: string[] = [line.trim()]
    i++
    while (i < lines.length && !blank(lines[i] ?? "") && !startsBlock(lines[i] ?? "", lines[i + 1])) {
      para.push((lines[i] ?? "").trim())
      i++
    }
    blocks.push({ t: "p", c: parseInline(para.join("\n")) })
  }
  return blocks
}

/** A list from line i: items of the same kind at the same indent; deeper lines belong to the item above. */
function parseList(lines: string[], from: number): [MdBlock, number] {
  const first = ITEM.exec(lines[from] ?? "")!
  const indent = (first[1] ?? "").length
  const ordered = /\d/.test(first[2] ?? "")
  const start = ordered ? Number.parseInt(first[2] ?? "1", 10) : 1
  const items: string[][] = []
  let i = from
  while (i < lines.length) {
    const line = lines[i] ?? ""
    const m = ITEM.exec(line)
    const sameList = m && (m[1] ?? "").length === indent && /\d/.test(m[2] ?? "") === ordered && m[3] !== undefined
    if (sameList) {
      const contentIndent = (m[1] ?? "").length + (m[2] ?? "").length + 1
      const body = [m[3] ?? ""]
      i++
      while (i < lines.length) {
        const l = lines[i] ?? ""
        if (blank(l)) {
          // A blank line continues the item only when the next text is indented under it.
          const next = lines.slice(i + 1).find((x) => !blank(x))
          if (next !== undefined && leading(next) >= contentIndent) {
            body.push("")
            i++
            continue
          }
          break
        }
        const nested = ITEM.exec(l)
        if (leading(l) >= Math.min(contentIndent, indent + 2)) {
          body.push(l.slice(Math.min(leading(l), contentIndent)))
          i++
          continue
        }
        if (nested || startsBlock(l, lines[i + 1])) break
        // A lazy line: plain text right under the item continues its paragraph.
        body.push(l.trim())
        i++
      }
      items.push(body)
      // Skip blank lines between items of the same list.
      let j = i
      while (j < lines.length && blank(lines[j] ?? "")) j++
      const after = ITEM.exec(lines[j] ?? "")
      if (j > i && after && (after[1] ?? "").length === indent && /\d/.test(after[2] ?? "") === ordered) i = j
      continue
    }
    break
  }
  return [{ t: "list", ordered, start, items: items.map((body) => parseBlocks(body)) }, i]
}

const leading = (line: string) => line.length - line.trimStart().length

function splitRow(line: string): string[] {
  const cells: string[] = []
  let cell = ""
  let code = false
  let s = line.trim().replace(/^\|/, "")
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1)
  for (let k = 0; k < s.length; k++) {
    const ch = s[k]
    if (ch === "\\" && s[k + 1] === "|") {
      cell += "|"
      k++
    } else if (ch === "`") {
      code = !code
      cell += ch
    } else if (ch === "|" && !code) {
      cells.push(cell.trim())
      cell = ""
    } else cell += ch
  }
  cells.push(cell.trim())
  return cells
}

function parseTable(lines: string[], from: number): [MdBlock, number] {
  const head = splitRow(lines[from] ?? "")
  const align: MdAlign[] = splitRow(lines[from + 1] ?? "").map((d) =>
    d.startsWith(":") && d.endsWith(":") ? "center" : d.endsWith(":") ? "end" : d.startsWith(":") ? "start" : null,
  )
  const rows: MdInline[][][] = []
  let i = from + 2
  while (i < lines.length && !blank(lines[i] ?? "") && (lines[i] ?? "").includes("|")) {
    const cells = splitRow(lines[i] ?? "")
    rows.push(head.map((_, k) => parseInline(cells[k] ?? "")))
    i++
  }
  return [{ t: "table", align: head.map((_, k) => align[k] ?? null), head: head.map((h) => parseInline(h)), rows }, i]
}

const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|#|\/|\.{1,2}\/)/i
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i

/** Web, mail, phone, relative and #anchor links; anything with another scheme (javascript:, data:) is dropped. */
export function safeHref(href: string): string | null {
  const h = href.trim()
  if (h === "") return null
  return SAFE_HREF.test(h) || !HAS_SCHEME.test(h) ? h : null
}

const PUNCT = /[!-/:-@[-`{-~]/
const URL_START = /^https?:\/\/[^\s<]*[^\s<.,:;"')\]!?]/

export function parseInline(src: string): MdInline[] {
  const out: MdInline[] = []
  let text = ""
  const flush = () => {
    if (text) out.push({ t: "text", v: text })
    text = ""
  }
  let i = 0
  while (i < src.length) {
    const ch = src[i] ?? ""
    const rest = src.slice(i)

    if (ch === "\\" && PUNCT.test(src[i + 1] ?? "")) {
      text += src[i + 1]
      i += 2
      continue
    }
    if (ch === "\n") {
      flush()
      out.push({ t: "br" })
      i++
      continue
    }
    if (ch === "`") {
      const run = /^`+/.exec(rest)![0]
      const close = src.indexOf(run, i + run.length)
      if (close !== -1 && src[close + run.length] !== "`") {
        let v = src.slice(i + run.length, close).replace(/\n/g, " ")
        if (v.length > 1 && v.startsWith(" ") && v.endsWith(" ") && v.trim() !== "") v = v.slice(1, -1)
        flush()
        out.push({ t: "code", v })
        i = close + run.length
        continue
      }
      text += run
      i += run.length
      continue
    }
    if (ch === "*" || ch === "_") {
      const double = src[i + 1] === ch
      const mark = double ? ch + ch : ch
      const before = src[i - 1] ?? " "
      const after = src[i + mark.length] ?? " "
      // _ inside a word (snake_case) is not emphasis; neither is a mark followed by a space.
      const canOpen = !/\s/.test(after) && !(ch === "_" && /[\p{L}\p{N}]/u.test(before))
      if (canOpen) {
        const close = findClose(src, i + mark.length, mark)
        if (close !== -1) {
          flush()
          const inner = parseInline(src.slice(i + mark.length, close))
          out.push(double ? { t: "strong", c: inner } : { t: "em", c: inner })
          i = close + mark.length
          continue
        }
      }
      text += mark
      i += mark.length
      continue
    }
    if (ch === "[") {
      const link = matchLink(src, i)
      if (link) {
        flush()
        const href = safeHref(link.href)
        const label = parseInline(link.label)
        if (href) out.push({ t: "link", href, c: label })
        else out.push(...label)
        i = link.end
        continue
      }
      const cite = /^\[(\d{1,3}(?:\s*,\s*\d{1,3})*)\]/.exec(rest)
      if (cite) {
        flush()
        out.push({ t: "cite", n: (cite[1] ?? "").split(",").map((n) => Number.parseInt(n.trim(), 10)) })
        i += cite[0].length
        continue
      }
    }
    if (ch === "h" && !/[\p{L}\p{N}]/u.test(src[i - 1] ?? " ")) {
      const url = URL_START.exec(rest)
      if (url) {
        flush()
        out.push({ t: "link", href: url[0], c: [{ t: "text", v: url[0] }] })
        i += url[0].length
        continue
      }
    }
    text += ch
    i++
  }
  flush()
  return out
}

/** The closing emphasis mark: not after a space, and for _ not before a letter. */
function findClose(src: string, from: number, mark: string): number {
  let k = from
  while (k < src.length) {
    if (src[k] === "\\") {
      k += 2
      continue
    }
    if (src[k] === "`") {
      const run = /^`+/.exec(src.slice(k))![0]
      const end = src.indexOf(run, k + run.length)
      k = end === -1 ? k + run.length : end + run.length
      continue
    }
    if (src.startsWith(mark, k) && k > from && !/\s/.test(src[k - 1] ?? " ")) {
      const next = src[k + mark.length] ?? " "
      // A single mark next to another of its kind belongs to a double one.
      if (mark.length === 1 && next === mark) {
        k += 2
        continue
      }
      if (!(mark[0] === "_" && /[\p{L}\p{N}]/u.test(next))) return k
    }
    k++
  }
  return -1
}

function matchLink(src: string, from: number): { label: string; href: string; end: number } | null {
  let depth = 0
  let k = from
  for (; k < src.length; k++) {
    if (src[k] === "\\") {
      k++
      continue
    }
    if (src[k] === "[") depth++
    else if (src[k] === "]" && --depth === 0) break
  }
  if (depth !== 0 || src[k + 1] !== "(") return null
  const close = src.indexOf(")", k + 2)
  if (close === -1) return null
  const target = src.slice(k + 2, close).trim()
  // A title after the URL ("…" or '…') is dropped; the label says what the link is.
  const href = (/^<([^>]*)>/.exec(target)?.[1] ?? target.split(/\s+/)[0] ?? "").trim()
  return { label: src.slice(from + 1, k), href, end: close + 1 }
}

/** The plain words of some inline content, for accessible names and copies. */
export function inlineText(nodes: MdInline[]): string {
  return nodes
    .map((n) => (n.t === "text" || n.t === "code" ? n.v : n.t === "br" ? "\n" : n.t === "cite" ? `[${n.n.join(", ")}]` : inlineText(n.c)))
    .join("")
}
