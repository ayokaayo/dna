// A silent, reproducible ~60-second walkthrough of real rendered pages.
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { chromiumPath } from '../../../packages/preview/src/index.ts'
const here = dirname(fileURLToPath(import.meta.url)), out = resolve(here, 'generated')
const require = createRequire(new URL('../../../packages/preview/package.json', import.meta.url))
const { chromium } = require('playwright-core')
const base = process.env.DNA_STUDY_URL ?? 'http://127.0.0.1:4303'
await mkdir(resolve(out, 'recording'), { recursive: true })
const browser = await chromium.launch({ executablePath: chromiumPath() })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: resolve(out, 'recording'), size: { width: 1440, height: 900 } } })
const page = await context.newPage()
const video = page.video()
try {
  const steps = [
    ['/demo/generated/zero-dashboard-light.html', 6],
    ['/demo/generated/punch-dashboard-light.html', 6],
    ['/demo/generated/orbit-dashboard-light.html', 6],
    ['/study/generated/density-0.75-form-light.html', 7],
    ['/study/generated/density-1-form-light.html', 7],
    ['/study/generated/density-1.25-form-light.html', 7],
    ['/study/generated/consumer.html', 7],
    ['dark', 8],
    ['/study/generated/index.html', 6],
  ]
  let deadline = Date.now()
  for (const [path, seconds] of steps) {
    deadline += seconds * 1000
    if (path === 'dark') await page.getByRole('button', { name: 'Use dark appearance' }).click()
    else await page.goto(`${base}${path}`)
    await page.evaluate(() => document.fonts.ready)
    await new Promise(resolve => setTimeout(resolve, Math.max(0, deadline - Date.now())))
    console.log(`Recorded ${path}`)
  }
  await context.close()
  await video.saveAs(resolve(out, 'walkthrough.webm'))
} finally { await browser.close() }
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', resolve(out, 'walkthrough.webm'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', resolve(out, 'walkthrough.mp4')])
console.log('Saved silent walkthrough.webm and walkthrough.mp4')
