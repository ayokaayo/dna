import { mkdtempSync, renameSync, writeFileSync } from "node:fs"
import type { Server } from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import harbor from "../../../examples/themes/harbor.theme.json" with { type: "json" }
import { chromiumPath, previewHtml, readSpec, screenshot, servePreview, type PreviewData } from "../src/index.ts"

const card: PreviewData = {
  spec: {
    version: 1,
    root: { type: "Card", props: { title: "Hello" }, slots: { default: [{ type: "Text", slots: { default: "From a spec" } }] } },
  },
  file: "hello.json",
  mode: "light",
  show: "both",
}

// The page's script bundles both renderers once per process; on a cold, busy CI runner that alone can take longer
// than a test's default 5 seconds, so build it before any test is timed.
beforeAll(() => previewHtml(card), 120_000)

describe("previewHtml", () => {
  it("embeds the spec without letting it close the script", async () => {
    const html = await previewHtml({ ...card, file: "</script><b>x</b>.json" })
    expect(html).toContain("window.__DNA_PREVIEW__ = ")
    expect(html).not.toContain("</script><b>")
    expect(html).toContain("--dna-color-bg-canvas")
  })

  it("adds the reload script only when asked", async () => {
    expect(await previewHtml(card)).not.toContain("EventSource")
    expect(await previewHtml(card, { reload: true })).toContain('new EventSource("/events")')
  })
})

describe("readSpec", () => {
  it("returns null for a file that isn't JSON, which the validator reports", () => {
    const dir = mkdtempSync(join(tmpdir(), "dna-preview-"))
    writeFileSync(join(dir, "bad.json"), "{ nope")
    expect(readSpec(join(dir, "bad.json"))).toBeNull()
  })
})

describe("servePreview", () => {
  let server: Server | undefined
  afterEach(() => new Promise<void>((done) => (server ? server.close(() => done()) : done())))

  it("reloads when the theme file changes too, and draws in it", async () => {
    const dir = mkdtempSync(join(tmpdir(), "dna-preview-"))
    const themes = mkdtempSync(join(tmpdir(), "dna-themes-"))
    const file = join(dir, "screen.json")
    const theme = join(themes, "harbor.theme.json")
    writeFileSync(file, JSON.stringify(card.spec))
    writeFileSync(theme, JSON.stringify(harbor))
    server = await servePreview(file, { port: 0, theme })
    const base = `http://localhost:${(server.address() as AddressInfo).port}`
    expect(await (await fetch(base)).text()).toContain("family=Fraunces")

    const reader = (await fetch(`${base}/events`)).body!.getReader()
    await reader.read()
    writeFileSync(theme, JSON.stringify({ ...harbor, shape: { ...harbor.shape, radius: 2 } }))
    const { value } = await reader.read()
    expect(new TextDecoder().decode(value)).toContain("data: changed")
    await reader.cancel()
  })

  it("serves the page and tells it to reload when the file is replaced", async () => {
    const dir = mkdtempSync(join(tmpdir(), "dna-preview-"))
    const file = join(dir, "screen.json")
    writeFileSync(file, JSON.stringify(card.spec))
    server = await servePreview(file, { port: 0 })
    const base = `http://localhost:${(server.address() as AddressInfo).port}`

    const page = await fetch(base)
    expect(page.status).toBe(200)
    expect(await page.text()).toContain("Hello")

    const events = await fetch(`${base}/events`)
    const reader = events.body!.getReader()
    await reader.read() // the connected comment
    // Saved the way many editors and agents save: a new file renamed over the old one.
    writeFileSync(join(dir, "next.tmp"), JSON.stringify(card.spec))
    renameSync(join(dir, "next.tmp"), file)
    const { value } = await reader.read()
    expect(new TextDecoder().decode(value)).toContain("data: changed")
    await reader.cancel()
  })
})

describe.skipIf(!chromiumPath())("in a browser", () => {
  async function text(data: PreviewData) {
    const { chromium } = await import("playwright-core")
    const browser = await chromium.launch({ executablePath: chromiumPath()! })
    try {
      const page = await browser.newPage()
      await page.setContent(await previewHtml(data))
      await page.waitForSelector("main, section.issues")
      return await page.evaluate(() => {
        const read = (selector: string) => document.querySelector<HTMLElement>(selector)?.innerText ?? null
        return {
          web: read("section[aria-label=Web]"),
          phone: read("section[aria-label=Phone]"),
          issues: read("section[aria-label='Spec issues']"),
          themeIssues: read("section[aria-label='Theme issues']"),
          theme: document.querySelector("section[aria-label=Web]")?.getAttribute("data-dna-theme") ?? null,
          accent: (() => {
            const web = document.querySelector("section[aria-label=Web]")
            return web ? getComputedStyle(web).getPropertyValue("--dna-color-bg-accent").trim() : null
          })(),
        }
      })
    } finally {
      await browser.close()
    }
  }

  it("draws a valid spec on web and phone", { timeout: 60_000 }, async () => {
    const { web, phone, issues } = await text(card)
    expect(web).toContain("From a spec")
    expect(phone).toContain("From a spec")
    expect(issues).toBeNull()
  })

  it("shows the issues instead of a broken screen", { timeout: 60_000 }, async () => {
    const { web, issues } = await text({ ...card, spec: { version: 1, root: { type: "Crad" } } })
    expect(web).toBeNull()
    expect(issues).toContain("unknown-component")
    expect(issues).toContain('Did you mean "Card"?')
  })

  it("draws in a theme made from parameters", { timeout: 60_000 }, async () => {
    const plain = await text(card)
    const themed = await text({ ...card, theme: harbor })
    expect(themed.theme).toBe("harbor")
    expect(themed.phone).toContain("From a spec")
    expect(themed.accent).not.toBe(plain.accent)
  })

  it("shows a theme's issues by path", { timeout: 60_000 }, async () => {
    const { web, themeIssues } = await text({ ...card, theme: { ...harbor, name: "Harbor" } })
    expect(web).toBeNull()
    expect(themeIssues).toContain("$.name")
  })

  it("takes a PNG", { timeout: 60_000 }, async () => {
    const png = await screenshot({ ...card, show: "web" }, { width: 800 })
    expect(png.subarray(1, 4).toString()).toBe("PNG")
  })
})

it.skipIf(!chromiumPath())("dims rich cell descriptions with disabled web rows", { timeout: 60_000 }, async () => {
  const { chromium } = await import("playwright-core")
  const browser = await chromium.launch({ executablePath: chromiumPath()! })
  try {
    const page = await browser.newPage()
    await page.setContent(await previewHtml({ ...card, show: "web", spec: { version: 1, root: { type: "Table", props: {
      label: "People", columns: [{ id: "owner", header: "Owner", kind: "person" }],
      rows: [
        { id: "disabled", isDisabled: true, cells: { owner: { kind: "person", label: "Vinna", description: "Designer" } } },
        { id: "enabled", cells: { owner: { kind: "person", label: "Miguel", description: "Researcher" } } },
      ],
    } } } }))
    await page.getByText("Designer").waitFor()
    const disabled = await page.getByText("Designer").evaluate(el => ({ color: getComputedStyle(el).color, rowColor: getComputedStyle(el.closest('tr')!).color, disabled: el.closest('tr')!.hasAttribute('data-disabled') }))
    expect(disabled.disabled).toBe(true)
    expect(disabled.color).toBe(disabled.rowColor)
    const enabled = await page.getByText("Researcher").evaluate(el => ({ color: getComputedStyle(el).color, rowColor: getComputedStyle(el.closest('tr')!).color }))
    expect(enabled.color).not.toBe(enabled.rowColor)
  } finally { await browser.close() }
})
