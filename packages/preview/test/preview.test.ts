import { mkdtempSync, renameSync, writeFileSync } from "node:fs"
import type { Server } from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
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
      await page.waitForSelector("main, section[aria-label='Spec issues']")
      return await page.evaluate(() => {
        const read = (selector: string) => document.querySelector<HTMLElement>(selector)?.innerText ?? null
        return { web: read("section[aria-label=Web]"), phone: read("section[aria-label=Phone]"), issues: read("section[aria-label='Spec issues']") }
      })
    } finally {
      await browser.close()
    }
  }

  it("draws a valid spec on web and phone", { timeout: 30_000 }, async () => {
    const { web, phone, issues } = await text(card)
    expect(web).toContain("From a spec")
    expect(phone).toContain("From a spec")
    expect(issues).toBeNull()
  })

  it("shows the issues instead of a broken screen", { timeout: 30_000 }, async () => {
    const { web, issues } = await text({ ...card, spec: { version: 1, root: { type: "Crad" } } })
    expect(web).toBeNull()
    expect(issues).toContain("unknown-component")
    expect(issues).toContain('Did you mean "Card"?')
  })

  it("takes a PNG", { timeout: 30_000 }, async () => {
    const png = await screenshot({ ...card, show: "web" }, { width: 800 })
    expect(png.subarray(1, 4).toString()).toBe("PNG")
  })
})
