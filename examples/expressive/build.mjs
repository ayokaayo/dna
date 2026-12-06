// node --import tsx examples/expressive/build.mjs [--capture]
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { validateScreen } from '../../packages/contracts/src/index.ts'
import { previewHtml, screenshot } from '../../packages/preview/src/index.ts'
import { checkTheme } from '../../packages/tokens/build/studio.ts'

const here = fileURLToPath(new URL('.', import.meta.url))
const out = resolve(here, 'generated')
await mkdir(out, { recursive: true })
const read = async path => JSON.parse(await readFile(path, 'utf8'))
const themes = [
  ['zero', '../../packages/tokens/src/themes/zero.theme.json'],
  ['punch', '../themes/punch.theme.json'],
  ['orbit', '../themes/orbit.theme.json'],
]
const screens = ['onboarding', 'files', 'empty', 'research', 'consumer-research']
const n = (type, props = {}, children, slots = {}) => ({ type, props, ...((children !== undefined || Object.keys(slots).length) && { slots: { ...slots, ...(children !== undefined && { default: children }) } }) })
const link = (label, href) => n('Link', { label, href })
const row = children => n('Stack', { direction: 'row', gap: 'md', wrap: true, align: 'center' }, children)
const text = (value, style = 'body.sm') => n('Text', { style }, value)
const sections = []
const checks = []
for (const [id, themeFile] of themes) {
  const theme = await read(resolve(here, themeFile))
  const check = checkTheme(theme)
  if (!check.ok) throw new Error(JSON.stringify(check.issues))
  checks.push({ theme: id, contrast: check.contrast })
  const cards = []
  for (const screen of screens) {
    const spec = await read(resolve(here, `${screen}.json`))
    const issues = validateScreen(spec)
    if (issues.length) throw new Error(JSON.stringify(issues))
    for (const mode of ['light', 'dark']) {
      const key = `${id}-${screen}-${mode}`
      const data = { spec, file: `${id} / ${screen} / ${mode}`, mode, show: 'both', theme }
      await writeFile(resolve(out, `${key}.html`), await previewHtml(data))
      if (process.argv.includes('--capture') || process.argv.includes(`--capture=${screen}`)) {
        await writeFile(resolve(out, `${key}.png`), await screenshot(data))
        console.log(`Captured ${key}`)
      }
      cards.push(n('Card', { title: `${screen} · ${mode}` }, [
        n('Image', { src: `${key}.png`, alt: `${id} ${screen} in ${mode}, web and native preview`, aspectRatio: 'landscape', fit: 'contain' }),
        row([link('Open live preview', `${key}.html`), link('Full screenshot', `${key}.png`), link('Full native content', `${key}-native-full.png`)]),
      ]))
    }
  }
  sections.push(n('Section', { title: id === 'zero' ? 'Zero · control' : id === 'punch' ? 'Punch · graphic' : 'Orbit · SaaS' }, [n('Grid', { columns: 2, gap: 'lg' }, cards)]))
}
const report = { version: 1, root: n('Stack', { gap: 'xl' }, [
  n('PageHeader', { title: 'A richer vocabulary', description: 'Coded artwork, typed rich content and predictable rendering. No reference images or generated assets.' }),
  n('Surface', { background: 'sunken', padding: 'lg', border: true }, [n('Stack', { gap: 'md' }, [
    text('What changed', 'heading.sm'),
    text('Illustration, DocumentCover and Image join the catalog. Avatar gains optional ring, typography and named presence. Cards and empty states accept visuals. Tables accept person and file cells.'),
    text('The same specs and recipe geometry run in all three themes. Theme tokens supply colours, type, corners and strokes. File covers identify themselves as illustrations. Typography and background colour establish identity; optional sketches depict UI or charts. No invented logo symbols or loose ornaments.'),
    text('Scope of evidence', 'heading.sm'),
    text('Includes one fresh-context, instruction-only consumer example, subsequently migrated to the revised ornament-free contracts. This is a smoke test, not an agent-success benchmark. Native screenshots use React Native Web. Existing benchmark outputs are unchanged. Buttons in these specs are illustrative.'),
  ])]),
  ...sections,
] ) }
const issues = validateScreen(report)
if (issues.length) throw new Error(JSON.stringify(issues))
await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2))
await writeFile(resolve(out, 'checks.json'), JSON.stringify(checks, null, 2))
await writeFile(resolve(out, 'index.html'), await previewHtml({ spec: report, file: 'Expressive vocabulary comparison', mode: 'light', show: 'web' }))
console.log(`Report: ${resolve(out, 'index.html')}`)
