/** Browser-level pilot evidence. Run against the local Vite server; no remote services. */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromiumPath } from '../../../packages/preview/src/index.ts'

const require = createRequire(new URL('../../../packages/preview/package.json', import.meta.url))
const webRequire = createRequire(new URL('../../../packages/web/package.json', import.meta.url))
const { chromium } = require('playwright-core')
const axe = await readFile(webRequire.resolve('axe-core/axe.min.js'), 'utf8')
const out = fileURLToPath(new URL('../generated/workflow/', import.meta.url))
await mkdir(out, { recursive: true })
const base = process.env.PILOT_URL ?? 'http://127.0.0.1:4304'
const browser = await chromium.launch({ executablePath: chromiumPath() })
const results = []
// Preserve the dependency finding in results; every unrelated violation still fails.
async function audit(page) {
  return await page.evaluate(async () => (await window.axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })).violations.map(v => ({
        id: v.id,
        knownDetachedPendingAnnouncement: v.id === 'role-img-alt' && v.nodes.every(n => {
          const el = n.target.length === 1 ? document.querySelector(n.target[0]) : null
          return el?.closest('[data-live-announcer]') && el.getAttribute('aria-labelledby')?.split(' ').every(id => !document.getElementById(id))
        }),
        nodes: v.nodes.map(n => ({ target: n.target, html: n.html, failure: n.failureSummary })),
      })))
}

try {
  for (const width of [1440, 390]) for (const mode of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: mode })
    const page = await context.newPage()
    page.setDefaultTimeout(6000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    try {
      await page.goto(`${base}/?demo=1#/settings`)
      const name = page.getByRole('textbox', { name: 'Workspace name', exact: true })
      const slug = page.getByRole('textbox', { name: 'Workspace URL', exact: true })
      await name.waitFor()
      await name.press('Tab')
      assert.equal(await slug.evaluate(el => document.activeElement === el), true)
      await name.fill('')
      await name.press('Tab')
      assert.notEqual(await name.getAttribute('aria-invalid'), 'true', 'No unexplained invalid state before app validation')
      await name.fill('   ')
      await slug.fill('Bad URL')
      await slug.press('Enter')
      await page.getByText('Use a workspace name between 1 and 80 characters.').waitFor()
      assert.equal(await name.evaluate(el => document.activeElement === el), true)
      await name.fill('Studio Meridian')
      await slug.fill('taken')
      await page.getByRole('radio', { name: 'Anyone in the workspace', exact: true }).press('Space')
      assert.equal(await page.getByRole('radio', { name: 'Anyone in the workspace', exact: true }).isChecked(), true)
      await slug.press('Enter')
      await page.getByRole('button', { name: 'Saving changes', exact: true }).waitFor()
      assert.equal(await slug.evaluate(el => el.readOnly && document.activeElement === el), true)
      await slug.press('Enter')
      await page.getByText('Simulated saves: 1', { exact: true }).waitFor()
      await page.getByText('That workspace URL is already taken. Choose another.').waitFor()
      assert.equal(await name.inputValue(), 'Studio Meridian')
      assert.equal(await slug.evaluate(el => document.activeElement === el), true)
      await slug.fill('studio-meridian')
      await slug.press('Enter')
      await page.getByText('Workspace saved for this session.', { exact: true }).waitFor()
      await name.fill('Retained after failure')
      await page.getByRole('button', { name: 'Fail next save', exact: true }).click()
      await name.press('Enter')
      await page.evaluate(() => { location.hash = '#/releases' })
      await page.getByRole('heading', { name: 'Releases', exact: true }).waitFor()
      // The demo transport settles after 900ms; remain off-route beyond that boundary.
      await new Promise(resolve => setTimeout(resolve, 1100))
      await page.evaluate(() => { location.hash = '#/settings' })
      await page.getByRole("alert").filter({ hasText: "Couldn't save your changes" }).waitFor()
      assert.equal(await name.inputValue(), 'Retained after failure')
      await name.fill('Retry uses current draft')
      await page.locator('form button[type=submit]').dblclick()
      // A pending save outlives the settings route.
      await page.evaluate(() => { location.hash = '#/releases' })
      await page.getByRole('heading', { name: 'Releases', exact: true }).waitFor()
      await page.evaluate(() => { location.hash = '#/settings' })
      await page.getByText('Workspace saved for this session.', { exact: true }).waitFor()
      assert.equal(await name.inputValue(), 'Retry uses current draft')
      await page.getByText('Simulated saves: 4', { exact: true }).waitFor()
      await name.fill('Unsaved draft stays')
      // The same DOM node must survive insertion; checking only its value would miss a remount.
      await name.evaluate(el => { window.originalNameInput = el })
      await page.getByRole('button', { name: 'Ask for a summary', exact: true }).click()
      const review = page.getByRole('group', { name: 'Add a workspace summary', exact: true })
      await review.waitFor()
      await page.evaluate(async () => { await Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))) })
      await page.addScriptTag({ content: axe })
      const reviewViolations = await audit(page)
      assert.deepEqual(reviewViolations.filter(v => !v.knownDetachedPendingAnnouncement), [])
      await page.screenshot({ path: `${out}/${width}-${mode}-review.png` })
      await review.getByRole('button', { name: 'Reject', exact: true }).click()
      assert.equal(await page.locator('[data-workspace-summary] [data-dna=Card]').count(), 0)
      await review.getByRole('button', { name: 'Undo', exact: true }).click()
      await review.getByRole('button', { name: 'Accept', exact: true }).click()
      await page.getByRole('button', { name: 'View settings', exact: true }).click()
      await review.waitFor({ state: 'hidden' })
      if (width === 1440) await page.waitForFunction(() => document.activeElement === document.querySelector('form[aria-label="Workspace settings"]'))
      await page.getByRole('heading', { name: 'Workspace summary', exact: true }).waitFor()
      assert.equal(await name.inputValue(), 'Unsaved draft stays')
      assert.equal(await name.evaluate(el => el === window.originalNameInput), true)
      const summary = page.locator('[data-workspace-summary]')
      assert.match(await summary.innerText(), /Retry uses current draft/)
      assert.doesNotMatch(await summary.innerText(), /Unsaved draft stays/)
      // Reopen the same request and undo it; baseline has no summary card.
      await page.getByRole('button', { name: 'Ask for a summary', exact: true }).click()
      await review.getByRole('button', { name: 'Undo', exact: true }).click()
      await page.getByRole('button', { name: 'View settings', exact: true }).click()
      await review.waitFor({ state: 'hidden' })
      if (width === 1440) await page.waitForFunction(() => document.activeElement === document.querySelector('form[aria-label="Workspace settings"]'))
      assert.equal(await summary.getByRole('heading').count(), 0)
      assert.equal(await name.evaluate(el => el === window.originalNameInput), true)
      await page.getByRole('button', { name: 'Discard changes', exact: true }).click()
      assert.equal(await name.inputValue(), 'Retry uses current draft')
      assert.equal(await name.evaluate(el => document.activeElement === el), true)
      await slug.fill('taken')
      await slug.press('Enter')
      await page.evaluate(() => { location.hash = '#/releases' })
      await page.getByRole('heading', { name: 'Releases', exact: true }).waitFor()
      await new Promise(resolve => setTimeout(resolve, 1100))
      await page.evaluate(() => { location.hash = '#/settings' })
      await page.getByText('That workspace URL is already taken. Choose another.').waitFor()
      assert.equal(await slug.evaluate(el => document.activeElement === el), true)
      // Boundary-length data must fit the actual summary and still validate.
      await name.fill('Long workspace '.repeat(5).trim())
      await slug.fill('a'.repeat(48))
      await slug.press('Enter')
      await page.getByText('Workspace saved for this session.', { exact: true }).waitFor()
      await page.getByRole('button', { name: 'Ask for a summary', exact: true }).click()
      await review.getByRole('button', { name: 'Accept', exact: true }).click()
      await page.getByRole('button', { name: 'View settings', exact: true }).click()
      await review.waitFor({ state: 'hidden' })
      if (width === 1440) await page.waitForFunction(() => document.activeElement === document.querySelector('form[aria-label="Workspace settings"]'))
      await page.getByRole('button', { name: 'Ask for a summary', exact: true }).click()
      await page.getByRole('button', { name: 'New chat', exact: true }).click()
      assert.equal(await review.count(), 0)
      await page.getByRole('button', { name: 'Close Release assistant', exact: true }).click()
      await page.locator('[data-dna="AssistantPanel"]').waitFor({ state: 'hidden' })
      await page.getByRole('heading', { name: 'Workspace summary', exact: true }).waitFor()
      await page.getByRole('button', { name: 'Ask for a summary', exact: true }).click()
      await review.getByRole('button', { name: 'Undo', exact: true }).waitFor()
      assert.equal(await review.getByRole('button', { name: 'Accept', exact: true }).count(), 0)
      await page.getByRole('button', { name: 'View settings', exact: true }).click()
      await review.waitFor({ state: 'hidden' })
      await page.addScriptTag({ content: axe })
      const violations = await audit(page)
      assert.deepEqual(violations.filter(v => !v.knownDetachedPendingAnnouncement), [])
      const overflow = await page.locator('main').evaluate(el => el.scrollWidth > el.clientWidth + 1)
      assert.equal(overflow, false)
      assert.deepEqual(errors, [])
      await page.locator('main').evaluate(el => { el.scrollTop = 0 })
      await page.screenshot({ path: `${out}/${width}-${mode}.png` })
      results.push({ width, mode, workflow: 'pass', violations, browserErrors: errors, horizontalOverflow: overflow, reviewViolations })
      console.log(`PASS ${width}px ${mode}: form, failures, retry, route return, review/reject/accept/undo, accessibility findings recorded, overflow`)
    } catch (error) {
      await page.screenshot({ path: `${out}/failure-${width}-${mode}.png` })
      console.error('Browser errors:', errors)
      throw error
    } finally { await context.close() }
  }
  await writeFile(`${out}/results.json`, JSON.stringify({ checkedAt: new Date().toISOString(), renderer: 'web / Chromium; mobile viewports are not real devices', results }, null, 2))
} finally { await browser.close() }
