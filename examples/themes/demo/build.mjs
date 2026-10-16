// node --import tsx examples/themes/demo/build.mjs [--prepare]
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { validateScreen } from '../../../packages/contracts/src/index.ts'
import { checkTheme } from '../../../packages/tokens/build/studio.ts'
import { previewHtml } from '../../../packages/preview/src/index.ts'

const here = fileURLToPath(new URL('.', import.meta.url))
const out = resolve(here, 'generated')
await mkdir(out, { recursive: true })
const read = async path => JSON.parse(await readFile(path, 'utf8'))
const themes = [
  { id: 'zero', title: 'Zero', detail: 'Control / neutral, quiet, familiar', file: resolve(here, '../../../packages/tokens/src/themes/zero.theme.json') },
  { id: 'punch', title: 'Punch', detail: 'Neo-brutalist / graphic edges, hard shadows, bold type', file: resolve(here, '../punch.theme.json') },
  { id: 'orbit', title: 'Orbit', detail: 'SaaS / indigo, soft elevation, rounded surfaces', file: resolve(here, '../orbit.theme.json') },
]
const screens = ['dashboard', 'form']
const modes = ['light', 'dark']
const n = (type, props = {}, children) => ({ type, props, ...(children === undefined ? {} : { slots: { default: children } }) })
const link = (label, href) => n('Link', { label, href })
const row = children => n('Stack', { direction: 'row', gap: 'md', wrap: true, align: 'center' }, children)
const text = value => n('Text', {}, value)
const checks = []
for (const theme of themes) {
  theme.params = await read(theme.file)
  const result = checkTheme(theme.params)
  if (!result.ok) throw new Error(JSON.stringify(result.issues))
  checks.push({ theme: theme.id, contrast: result.contrast })
  for (const screen of screens) {
    const spec = await read(resolve(here, `${screen}.json`))
    const issues = validateScreen(spec)
    if (issues.length) throw new Error(JSON.stringify(issues))
    for (const mode of modes) {
      const key = `${theme.id}-${screen}-${mode}`
      const preview = { version: 1, root: n('Stack', { gap: 'xl' }, [
        n('Surface', { background: 'sunken', padding: 'md', border: true }, [n('Stack', { gap: 'sm' }, [
          text(`${theme.title} · ${theme.detail}`),
          row(themes.map(t => link(t.title, `${t.id}-${screen}-${mode}.html`))),
          row([link('Dashboard', `${theme.id}-dashboard-${mode}.html`), link('Form', `${theme.id}-form-${mode}.html`), link(mode === 'light' ? 'Dark mode' : 'Light mode', `${theme.id}-${screen}-${mode === 'light' ? 'dark' : 'light'}.html`), link('Compare all three', 'index.html')]),
        ])]), spec.root,
      ]) }
      const wrapperIssues = validateScreen(preview)
      if (wrapperIssues.length) throw new Error(JSON.stringify(wrapperIssues))
      await writeFile(resolve(out, `${key}.html`), await previewHtml({ spec: preview, file: `DNA theme study / ${theme.title} / ${screen} / ${mode}`, mode, show: 'both', theme: theme.params }))
    }
  }
}
await writeFile(resolve(out, 'checks.json'), JSON.stringify(checks, null, 2))
if (process.argv.includes('--prepare')) {
  console.log(`Prepared 12 live previews with validated themes and specs: ${out}`)
  process.exit(0)
}
const panels = []
for (const screen of screens) {
  const modePanels = []
  for (const mode of modes) {
    modePanels.push(n('Grid', { columns: 3, gap: 'lg' }, themes.map(theme => {
      const key = `${theme.id}-${screen}-${mode}`
      return n('Card', { title: theme.title, description: theme.detail, level: 2 }, [
        link(`Explore ${theme.title} · ${screen} · ${mode}`, `${key}.html`),
        row([link('Full-size image', `${key}.png`), link('CSS export', `exports/${theme.id}/theme.css`)]),
      ])
    })))
  }
  panels.push(n('Tabs', { label: `${screen} colour mode`, variant: 'index', tabs: modes.map(mode => ({ id: mode, label: mode === 'light' ? 'Light' : 'Dark', icon: mode === 'light' ? 'sun' : 'moon' })) }, modePanels))
}
const gallery = { version: 1, root: n('Stack', { gap: 'xl', padding: 'lg' }, [
  n('PageHeader', { eyebrow: 'DNA / THEME STUDY 02', title: 'Three identities. One system.', description: 'Zero is the control. Punch pushes toward neo-brutalism. Orbit gives us a conventional SaaS comparison. The content and component layout stay identical.' }),
  n('Tabs', { label: 'Example screen', tabs: [{ id: 'dashboard', label: 'Dashboard' }, { id: 'form', label: 'Form' }] }, panels),
  n('Section', { title: 'What changes — and what stays fixed' }, [
    n('Table', { label: 'Theme parameter comparison', columns: [
      { id: 'name', header: 'Theme', width: 'fill' }, { id: 'font', header: 'Typeface' }, { id: 'corners', header: 'Corners' }, { id: 'edge', header: 'Edges' }, { id: 'shadow', header: 'Shadow' },
    ], rows: themes.map(t => ({ id: t.id, cells: { name: t.title, font: t.params.type.text[0], corners: `${t.params.shape.radius}px`, edge: `${t.params.shape.stroke}px / ${t.params.color.strokes}`, shadow: t.params.shape.shadowStyle ?? 'soft' } })) }),
    text('The same two JSON specs drive every preview. All differences come from theme parameters: colours, type, spacing, radius, borders, shadows, motion and icon weight. No per-theme screen styling or token overrides.'),
    text('Open a preview to switch identities on the same screen and inspect the form controls. The phone uses React Native through react-native-web. These are layout demos; Save changes and New project are illustrative actions.'),
    text('The neutral control stays unchanged. Punch adds two reusable theme capabilities: graphic structural borders and hard offset shadows. All three themes pass their generated contrast checks in both modes.'),
  ]),
] ) }
const issues = validateScreen(gallery)
if (issues.length) throw new Error(JSON.stringify(issues))
await writeFile(resolve(out, 'comparison.screen.json'), JSON.stringify(gallery, null, 2))
const images = {}
for (const theme of themes) for (const screen of screens) for (const mode of modes) {
  const key = `${theme.id}-${screen}-${mode}`
  images[`${key}.html`] = (await readFile(resolve(out, `${key}.png`))).toString('base64')
}
let html = await previewHtml({ spec: gallery, file: 'DNA / Theme comparison', mode: 'light', show: 'web' })
html = html.replace('</body>', `<script>
const images = ${JSON.stringify(images)};
function previews() {
 document.querySelectorAll('a[href$=".html"]').forEach(a => {
  if (a.querySelector('img') || !images[a.getAttribute('href')]) return;
  const img = document.createElement('img'); img.src = 'data:image/png;base64,' + images[a.getAttribute('href')];
  img.alt = a.textContent; img.className = 'w-full rounded-md'; img.loading = 'lazy';
  a.classList.add('flex-col', 'items-start', 'gap-sm'); a.prepend(img);
 });
}
new MutationObserver(previews).observe(document.getElementById('root'), { childList: true, subtree: true }); previews();
</script></body>`)
await writeFile(resolve(out, 'index.html'), html)
console.log(`Built comparison and 12 live previews: ${resolve(out, 'index.html')}`)
