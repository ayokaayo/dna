import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromiumPath } from '../../../packages/preview/src/index.ts'

const here = dirname(fileURLToPath(import.meta.url))
const out = resolve(here, 'generated')
const require = createRequire(new URL('../../../packages/preview/package.json', import.meta.url))
const webRequire = createRequire(new URL('../../../packages/web/package.json', import.meta.url))
const { chromium } = require('playwright-core')
const axe = await readFile(webRequire.resolve('axe-core/axe.min.js'), 'utf8')
const manifest = JSON.parse(await readFile(resolve(out, 'manifest.json'), 'utf8'))
const exported = JSON.parse(await readFile(resolve(out, 'export/native.json'), 'utf8'))
const browser = await chromium.launch({ executablePath: chromiumPath() })
const consumerOnly = process.argv.includes('--consumer')
const density = consumerOnly ? JSON.parse(await readFile(resolve(out, 'results.json'), 'utf8')).density : [], consumer = []
try {
  for (const item of consumerOnly ? [] : manifest) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    try {
      await page.goto(pathToFileURL(resolve(out, `${item.key}.html`)).href)
      await page.locator('.web [data-dna="Button"]').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      const measures = await page.evaluate(() => {
        const measure = (pane, attr) => {
          const root = pane.querySelector(`[${attr}="${attr === 'data-dna' ? '' : 'dna:'}Stack"]`)
          const buttons = [...pane.querySelectorAll('button, [role="button"]')].filter(e => e.getBoundingClientRect().height > 0)
          const items = [...pane.querySelectorAll(`[${attr}="${attr === 'data-dna' ? '' : 'dna:'}ListItem"]`)]
          const limit = Math.min(pane.getBoundingClientRect().bottom, innerHeight)
          const heading = pane.querySelector('h1, [role="heading"]')
          return {
            contentHeight: Math.round(root.getBoundingClientRect().height),
            gap: getComputedStyle(root).gap,
            minButtonHeight: Math.min(...buttons.map(b => b.getBoundingClientRect().height)),
            firstButtonHeight: buttons[0].getBoundingClientRect().height,
            headingFontSize: heading && getComputedStyle(heading).fontSize,
            fullyVisibleListItems: items.filter(e => e.getBoundingClientRect().bottom <= limit).length,
            totalListItems: items.length,
            horizontalOverflow: pane.scrollWidth > pane.clientWidth + 1,
          }
        }
        return { web: measure(document.querySelector('.web'), 'data-dna'), native: measure(document.querySelector('.phone'), 'data-testid') }
      })
      await page.addScriptTag({ content: axe })
      const violations = await page.evaluate(async () => (await window.axe.run('.web', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })).violations.map(v => ({ id: v.id, count: v.nodes.length })))
      assert.deepEqual(errors, [])
      assert.deepEqual(violations, [], item.key)
      await page.screenshot({ path: resolve(out, `${item.key}.png`), fullPage: true })
      await page.addStyleTag({ content: '.phone {height:auto;min-height:844px}' })
      await page.locator('.phone').screenshot({ path: resolve(out, `${item.key}-native.png`) })
      density.push({ ...item, ...measures, violations, browserErrors: errors })
      console.log(`Measured ${item.key}`)
    } finally { await page.close() }
  }
  // Assert the experimental controls and the expected physical consequences.
  for (const screen of ['dashboard', 'form']) for (const mode of ['light', 'dark']) for (const platform of ['web', 'native']) {
    const group = density.filter(d => d.screen === screen && d.mode === mode)
    assert.equal(new Set(group.map(d => d[platform].headingFontSize)).size, 1, 'Density must not alter typography')
    assert.ok(group[0][platform].contentHeight < group[2][platform].contentHeight, 'Density should affect occupied height')
    assert.ok(group[0][platform].firstButtonHeight < group[2][platform].firstButtonHeight, 'Density should affect controls')
  }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(pathToFileURL(resolve(out, 'consumer.html')).href)
  await page.locator('#export-web input').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const mode of ['light', 'dark']) {
    if (mode === 'dark') await page.getByRole('button', { name: 'Use dark appearance' }).click()
    await page.waitForFunction(m => document.querySelector('#consumer').dataset.theme === m, mode)
    // Web transitions settle before we compare values to the exported native artifact.
    await page.waitForTimeout(500)
    const actual = await page.evaluate(({ expected, size }) => {
      const swatch = document.createElement('span'); swatch.style.backgroundColor = expected; document.body.append(swatch)
      const color = getComputedStyle(swatch).backgroundColor; swatch.remove()
      const sample = id => {
        const root = document.querySelector(id)
        const save = [...root.querySelectorAll('button, [role="button"]')].find(b => b.textContent === 'Save changes')
        return { color: getComputedStyle(save).backgroundColor, height: save.getBoundingClientRect().height }
      }
      return { expected: { color, height: size }, web: sample('#export-web'), native: sample('#export-native') }
    }, { expected: exported.color[mode].bg.accent, size: exported.controlSize.md })
    assert.deepEqual(actual.web, actual.expected, 'Web must resolve exported tokens')
    assert.deepEqual(actual.native, actual.expected, 'Native must resolve exported tokens')
    await page.screenshot({ path: resolve(out, `consumer-${mode}.png`), fullPage: true })
    consumer.push({ mode, ...actual })
  }
  await page.locator('#export-web').getByLabel('Display name').fill('Miguel Ferreira')
  assert.equal(await page.locator('#export-web').getByLabel('Display name').inputValue(), 'Miguel Ferreira')
  await page.locator('#export-web').getByRole('button', { name: 'Delete account' }).click()
  await page.getByRole('dialog').waitFor()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  assert.deepEqual(errors, [])
  await page.close()
  await writeFile(resolve(out, 'results.json'), JSON.stringify({ density, consumer, consumerBrowserErrors: errors, consumerInteraction: 'Edit display name; open/cancel dialog; switch light/dark' }, null, 2))
  console.log('Passed 12 density cases and exported web/native token and interaction checks')
} finally { await browser.close() }
