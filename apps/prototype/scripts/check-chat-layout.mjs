/** Regression for a content-sized assistant leaving a canvas strip in its dock. */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import { chromiumPath } from '../../../packages/preview/src/index.ts'

const require = createRequire(new URL('../../../packages/preview/package.json', import.meta.url))
const { chromium } = require('playwright-core')
const browser = await chromium.launch({ executablePath: chromiumPath() })
const out = new URL('../generated/chat-layout/', import.meta.url).pathname
await mkdir(out, { recursive: true })
try {
  for (const width of [1440, 2048, 390]) for (const mode of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, colorScheme: mode })
    try {
      await page.goto(`${process.env.PILOT_URL ?? 'http://127.0.0.1:4304'}/#/releases`)
      await page.getByRole('button', { name: 'Assistant', exact: true }).click()
      const panel = page.locator('[data-dna="AssistantPanel"]')
      await panel.waitFor()
      await page.evaluate(async () => { await Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))) })
      for (const route of ['releases', 'settings']) {
        await page.evaluate(route => { location.hash = `#/${route}` }, route)
        await page.getByRole('heading', { name: route === 'settings' ? 'Your workspace, at a glance' : 'What are we shipping?', exact: true }).waitFor()
        const geometry = await panel.evaluate(el => {
          const rect = node => { const r = node.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom } }
          const dock = el.closest('[data-dna="AppShellAssistant"], [data-dna="AppShellAssistantSheet"]')
          const conversation = el.querySelector('[data-dna="Conversation"]')
          return { panel: rect(el), dock: rect(dock), conversation: rect(conversation), color: getComputedStyle(el).backgroundColor }
        })
        console.log(width, mode, route, JSON.stringify(geometry))
        assert.ok(Math.abs(geometry.panel.right - geometry.dock.right) <= 1, 'Panel must fill the dock to its right edge')
        assert.ok(Math.abs(geometry.panel.bottom - geometry.dock.bottom) <= 1, 'Panel must fill dock height')
        assert.ok(Math.abs(geometry.conversation.right - geometry.panel.right) <= 1, 'Conversation must fill panel width')
        assert.ok(Math.abs(geometry.conversation.bottom - geometry.panel.bottom) <= 1, 'Conversation must fill remaining panel height')
        await page.screenshot({ path: `${out}/${width}-${mode}-${route}.png` })
      }
    } finally { await page.close() }
  }
} finally { await browser.close() }
