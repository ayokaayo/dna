import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { previewHtml } from '../../../packages/preview/src/index.ts'
import { validateScreen } from '../../../packages/contracts/src/index.ts'
const here = dirname(fileURLToPath(import.meta.url)), out = resolve(here, 'generated')
const results = JSON.parse(await readFile(resolve(out, 'results.json'), 'utf8'))
const n = (type, props = {}, children) => ({ type, props, ...(children !== undefined && { slots: { default: children } }) })
const text = value => n('Text', { style: 'body.sm' }, value)
const link = (label, href) => n('Link', { label, href })
const row = children => n('Stack', { direction: 'row', gap: 'md', wrap: true }, children)
const panels = []
for (const screen of ['dashboard', 'form']) for (const mode of ['light', 'dark']) {
  panels.push(n('Section', { title: `${screen} · ${mode}` }, [n('Grid', { columns: 3, gap: 'lg' }, results.density.filter(d => d.screen === screen && d.mode === mode).map(d => n('Card', { title: `${d.density}× density`, description: `Web ${d.web.contentHeight}px · phone content ${d.native.contentHeight}px · controls ${d.web.firstButtonHeight}px` }, [
    n('Image', { src: `${d.key}.png`, alt: `${screen} at density ${d.density} in ${mode}`, aspectRatio: 'landscape', fit: 'contain' }),
    row([link('Live preview', `${d.key}.html`), link('Full image', `${d.key}.png`), link('Full phone content', `${d.key}-native.png`)]),
  ])))]))
}
const spec = { version: 1, root: n('Stack', { gap: 'xl', padding: 'lg' }, [
  n('PageHeader', { eyebrow: 'DNA / THEME STUDY', title: 'Density, portability, and review', description: 'The same screens, controlled changes, and a theme used outside the preview.' }),
  row([link('Three-identity comparison', '../../demo/generated/index.html'), link('Export consumer', 'consumer.html'), link('60-second walkthrough', 'walkthrough.mp4'), link('Claude review and dispositions', 'review.html')]),
  n('Section', { title: 'What the measurements tell us' }, [
    text('Only Orbit’s space.density changes: 0.75, 1.0, 1.25. Screen specs, typography, colours and viewport stay fixed. Density scales spacing and controls together; headings remain 24px throughout.'),
    n('Table', { label: 'Light-mode measurements; dark mode matches', columns: [{ id: 'density', header: 'Density' }, { id: 'control', header: 'Control height' }, { id: 'dashboard', header: 'Dashboard / web' }, { id: 'form', header: 'Form / web' }, { id: 'phone', header: 'Form / phone content' }], rows: [0.75, 1, 1.25].map(d => { const a = results.density.find(r => r.density === d && r.screen === 'dashboard' && r.mode === 'light'); const b = results.density.find(r => r.density === d && r.screen === 'form' && r.mode === 'light'); return { id: String(d), cells: { density: `${d}×`, control: `${a.web.firstButtonHeight}px`, dashboard: `${a.web.contentHeight}px`, form: `${b.web.contentHeight}px`, phone: `${b.native.contentHeight}px` } } }) }),
    text('Compact reduces web form height from 603px to 504px (16%). Its controls also shrink from 36px to 27px. That tradeoff matters on phones: density is currently a combined spacing/control parameter, not an independent touch-target policy. Keep the default unchanged; evaluate a platform-specific control floor in the real-phone workflow.'),
    text('All 12 cases have no horizontal pane overflow, no browser errors and no axe findings in the web pane for the checked WCAG 2.0/2.1 A/AA rules. Phone content still requires scrolling at every density. These static phone previews and automated checks are not a touch-usability or screen-reader audit.'),
  ]),
  ...panels,
  n('Section', { title: 'Exported files, separate consumer' }, [
    text('This React entry point loads CLI-exported theme.css and native.json. Its bundle includes neither the theme compiler nor the preview page. Both renderers resolve the exported 36px control height and the exact light/dark accent colours. Mode switching, editing a field and opening/cancelling a dialog were exercised.'),
    text('This proves artifact consumption by a separate local application using workspace DNA packages. It does not prove clean installation from a published package or real-device rendering. Fonts are loaded separately by the application.'),
    row([link('Open interactive consumer', 'consumer.html'), link('CSS artifact', 'export/theme.css'), link('Native artifact', 'export/native.json'), link('Raw measurements', 'results.json')]),
    n('Grid', { columns: 2, gap: 'lg' }, ['light', 'dark'].map(mode => n('Card', { title: `Export consumer · ${mode}` }, [n('Image', { src: `consumer-${mode}.png`, alt: `Export consumer in ${mode}`, aspectRatio: 'landscape', fit: 'contain' })]))),
  ]),
  n('Section', { title: 'Claude’s independent review' }, [
    text('Claude found no blocking defects in the pinned theme/vocabulary implementation. It supported the constrained vocabulary and honest evidence boundaries. Two concrete rendering defects were reproduced and fixed: thumbnail fallback text and disabled rich-row description colours. Gallery editor controls remain a minor follow-up.'),
    text('Next evidence: the complete working flow with failure/recovery and a real phone check. A small repeated instruction-only composition experiment can later test consistency; one successful example does not establish a success rate.'),
    link('Read the full review and dispositions', 'review.html'),
  ]),
] ) }
assert.deepEqual(validateScreen(spec), [])
await writeFile(resolve(out, 'report.screen.json'), JSON.stringify(spec, null, 2))
await writeFile(resolve(out, 'index.html'), await previewHtml({ spec, file: 'DNA / Density and export evidence', mode: 'light', show: 'web' }))
const review = await readFile(resolve(here, '../../../docs/reviews/2026-10-15-claude-theme-vocabulary.md'), 'utf8')
await writeFile(resolve(out, 'review.html'), await previewHtml({ spec: { version: 1, root: n('Markdown', { text: review }) }, file: 'Claude review', mode: 'light', show: 'web' }))
console.log('Built study report and review')

await mkdir(resolve(out, 'evidence'), { recursive: true })
for (const name of ['consumer-original-brief.md', 'consumer-original.json']) await copyFile(resolve(here, '../../../docs/reviews/evidence', name), resolve(out, 'evidence', name))
