// Real-browser regression checks; run after build.mjs. No reference screenshots are inputs.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { chromiumPath, previewHtml } from '../../packages/preview/src/index.ts'

const here = fileURLToPath(new URL('.', import.meta.url))
const previewRequire = createRequire(new URL('../../packages/preview/package.json', import.meta.url))
const webRequire = createRequire(new URL('../../packages/web/package.json', import.meta.url))
const { chromium } = previewRequire('playwright-core')
const axeSource = await readFile(webRequire.resolve('axe-core/axe.min.js'), 'utf8')
const browser = await chromium.launch({ executablePath: chromiumPath() })
const results = []
try {
  for (const theme of ['zero', 'punch', 'orbit']) for (const mode of ['light', 'dark']) for (const screen of ['onboarding', 'files', 'empty', 'research', 'consumer-research']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
    try {
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.goto(pathToFileURL(resolve(here, `generated/${theme}-${screen}-${mode}.html`)).href)
      await page.evaluate(() => document.fonts.ready)
      await page.locator('.web [data-dna]').first().waitFor()
      const dimensions = await page.evaluate(() => {
        const row = document.querySelector('.web [data-dna="Table"] tbody tr')
        const cover = document.querySelector('.web [data-dna="DocumentCover"]')
        return { rowHeight: row ? row.getBoundingClientRect().height : null, coverMargin: cover ? getComputedStyle(cover).marginLeft : null }
      })
      assert.ok(dimensions.rowHeight === null || dimensions.rowHeight < 120, `${theme}/${screen}/${mode}: rich row collapsed (${dimensions.rowHeight}px)`)
      if (dimensions.coverMargin !== null) assert.equal(dimensions.coverMargin, '0px', 'Cover must not inherit browser figure margins')
      await page.addScriptTag({ content: axeSource })
      const violations = await page.evaluate(async () => (await window.axe.run('.web', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.html) })))
      assert.deepEqual(violations, [], `${theme}/${screen}/${mode}: axe violations`)
      assert.deepEqual(errors, [], `${theme}/${screen}/${mode}: browser errors`)
      await page.addStyleTag({ content: '.phone { height: auto; min-height: 844px; }' })
      await page.locator('.phone').screenshot({ path: resolve(here, `generated/${theme}-${screen}-${mode}-native-full.png`) })
      results.push({ theme, screen, mode, ...dimensions, violations, browserErrors: errors })
      console.log(`Checked ${theme}/${screen}/${mode}`)
    } finally { await page.close() }
  }
  // Long unbroken content and small containers stress actual layout, not jsdom.
  const theme = JSON.parse(await readFile(resolve(here, '../themes/punch.theme.json'), 'utf8'))
  const page = await browser.newPage({ viewport: { width: 1000, height: 1000 } })
  try {
    const spec = { version: 1, root: { type: 'DocumentCover', props: { brand: 'M'.repeat(40), title: 'W'.repeat(120), subtitle: 'A'.repeat(160), footer: 'B'.repeat(80) } } }
    await page.setContent(await previewHtml({ spec, file: 'Long cover stress case', mode: 'light', show: 'both', theme }))
    await page.locator('[data-dna="DocumentCover"]').waitFor()
    await page.addStyleTag({ content: '.web { flex: none; width: 240px; } .phone { width: 320px !important; }' })
    const overflow = await page.evaluate(() => [...document.querySelectorAll('[data-dna="DocumentCover"], [data-testid="dna:DocumentCover"]')].map(el => ({ width: el.clientWidth, scroll: el.scrollWidth })))
    assert.equal(overflow.length, 2)
    assert.ok(overflow.every(d => d.scroll <= d.width + 1), `Long cover overflow: ${JSON.stringify(overflow)}`)
    results.push({ check: 'long-cover-web-and-native', overflow })
  } finally { await page.close() }
  await writeFile(resolve(here, 'generated/browser-checks.json'), JSON.stringify(results, null, 2))
  console.log(`Passed ${results.length} browser checks`)
} finally { await browser.close() }
