// Build the reviewed 2026-10-15 evidence as a portable HTML document.
// Run from the repo root: node --import tsx evals/report/build.mjs
// Layout stays a validated DNA spec. Document-only image previews enhance its
// evidence links; no component contract or benchmark output is changed.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { validateScreen } from '@dna/contracts'
import { previewHtml } from '@dna/preview'

const root = fileURLToPath(new URL('../../', import.meta.url))
const stamp = '2026-10-15-codex'
const resultDir = resolve(root, 'evals/results', stamp)
const runDir = resolve(root, 'evals/runs', stamp)
const out = resolve(runDir, 'report')
const summary = JSON.parse(await readFile(resolve(resultDir, 'summary.json'), 'utf8'))
const review = await readFile(resolve(resultDir, 'visual-review.md'), 'utf8')
const observations = review.split('\n').filter(line => /^\| \d{2} /.test(line)).map(line => line.split('|').slice(1, -1).map(cell => cell.trim()))
const names = { react: 'Plain React', 'react-dna': 'React + DNA', spec: 'DNA specs' }
const n = (type, props = {}, children) => ({ type, props, ...(children === undefined ? {} : { slots: { default: children } }) })
const stack = children => n('Stack', { gap: 'lg' }, children)
const text = value => n('Text', {}, value)
const md = value => n('Markdown', { text: value })
const grid = (children, columns = 3) => n('Grid', { columns, gap: 'lg' }, children)
const section = (title, description, children) => n('Section', { title, description }, children)
const card = (title, description, children) => n('Card', { title, ...(description ? { description } : {}) }, children)
const assets = {}
async function shot(run, mode) {
  const file = `${mode}.png`
  const id = `${run.brief.id}-${run.condition}-${file}`
  const path = resolve(runDir, `${run.brief.id}-${run.condition}-codex`, file)
  assets[id] ??= (await readFile(path)).toString('base64')
  return n('Link', { label: `Open ${names[run.condition]} · ${mode.replace('-', ' ')} at full size`, href: `#image-${id}`, external: true })
}
const byBrief = [...new Set(summary.runs.map(run => run.brief.id))].map(id => summary.runs.filter(run => run.brief.id === id))
const modes = ['web-light', 'web-dark', 'phone-light']
const galleryPanels = []
for (const mode of modes) {
  const sections = []
  for (const [index, runs] of byBrief.entries()) {
    const chosen = mode === 'phone-light' ? runs.filter(run => run.condition === 'spec') : runs
    const cards = []
    for (const run of chosen) {
      const observation = observations[index][['react', 'react-dna', 'spec'].indexOf(run.condition) + 1]
      cards.push(card(names[run.condition], null, [
        ...(mode === 'phone-light' ? [] : [n('Text', { style: 'label.md', color: run.a11y[mode.slice(4)].violations ? 'warning' : 'success' }, `${run.a11y[mode.slice(4)].violations} axe affected nodes · ${mode.slice(4)} mode`)]),
        await shot(run, mode),
        text(observation),
      ]))
    }
    sections.push(section(`${String(index + 1).padStart(2, '0')} / ${runs[0].brief.title}`, mode === 'phone-light' ? 'React Native through the web preview. Initial viewport only; not a device test.' : 'Original output, unchanged. Open an image to inspect it at full size.', [grid(cards)]))
  }
  galleryPanels.push(stack(sections))
}
const releaseRuns = byBrief[1].filter(run => run.condition !== 'spec')
const releaseImages = await Promise.all(releaseRuns.map(async run => card(names[run.condition], run.condition === 'react' ? 'Dark text on dark surfaces breaks readability.' : 'Shared text and surface roles stay readable.', [await shot(run, 'web-dark')])) )
const overview = stack([
  grid([
    n('Metric', { label: 'Rendered and valid', value: '30 / 30' }),
    n('Metric', { label: 'DNA axe findings · both modes', value: '0' }),
    n('Metric', { label: 'Screenshots reviewed', value: '70' }),
  ]),
  n('Banner', { tone: 'success', title: 'The evidence gate is met. Move on to the theme demo.', description: 'DNA kept system styling consistent and passed automated accessibility checks in this batch. Human review still found missed details.' }),
  section('01 / What the numbers say', 'Ten briefs per condition. All 30 Codex runs finished without quota interruption.', [
    n('Table', { label: 'Benchmark results by condition', columns: [
      { id: 'condition', header: 'Condition', width: 'fill' },
      { id: 'complete', header: 'Rendered / valid' },
      { id: 'light', header: 'Axe · light', kind: 'number' },
      { id: 'dark', header: 'Axe · dark', kind: 'number' },
      { id: 'minutes', header: 'Minutes', kind: 'number' },
    ], rows: summary.groups.map(g => ({ id: g.condition, cells: { condition: names[g.condition], complete: `${g.completed}/${g.eligibleRuns} · ${g.valid}/${g.eligibleRuns}`, light: g.a11yLight, dark: g.a11yDark, minutes: Number(g.minutes.toFixed(2)) } })) }),
    md('Axe figures are **mean affected nodes per screen**, summed across rules. Minutes are per-run means. Zero findings does not prove complete accessibility. DNA was faster in this batch, but specs describe layouts while React outputs sometimes added behaviour or charts; these are not equivalent functional deliverables.'),
  ]),
  section('02 / The difference is visible in dark mode', 'Release review · the same brief, captured by the same outer scorer.', [grid(releaseImages, 2)]),
  section('03 / What we can conclude', 'The result is useful without claiming that every DNA screen is better.', [grid([
    card('System rules held', 'Supported by this batch', [text('All 20 DNA outputs had zero axe findings in light and dark. Shared typography, controls and theme roles stayed consistent across the ten briefs.')]),
    card('Design judgement still matters', 'Observed in the screenshots', [text('Plain React often produced considered layouts. DNA sometimes detached avatars from names, repeated row actions in a separate list, or made mobile file headers too verbose.')]),
    card('The full agent loop is unproven', 'A limitation to fix', [text('Codex validated its outputs but could not launch Chrome inside its sandbox. The outer scorer took the screenshots afterwards; this was not an agent-led visual repair loop.')]),
  ])]),
  md('**Read the evidence:** use Screens to compare all ten briefs in light, dark and phone views. Method explains the measurements and interrupted Claude batch. Next sets out the theme demo.'),
])
const method = stack([
  section('The experiment', 'One Codex batch · 15 October 2026', [md('Ten product briefs, each attempted in three conditions:\n\n1. **Plain React:** React with freely authored styling.\n2. **React + DNA:** app code using DNA components.\n3. **DNA specs:** validated JSON layouts rendered through DNA.\n\nAll 30 outputs rendered and had zero type or spec issues. Sixty web images and ten phone previews were visually reviewed. The review is qualitative and was not blinded.')]),
  grid([
    card('What the checks mean', null, [md('- **Completed:** the output renders without a page error.\n- **Valid:** no type errors in agent files, or no spec validation issues.\n- **Axe:** affected nodes summed across WCAG A/AA rules, including contrast.\n- **Time:** recorded duration per run; no functional-completeness adjustment.\n- **Raw values:** allowed in plain React, so their count is not a defect score.')]),
    card('What we did not establish', null, [md('- Interaction correctness or full brief completion.\n- Content outside nested scroll viewports.\n- Alternate states behind controls.\n- Native-device behaviour.\n- Repeated-run stability or a pinned-model comparison.\n- A general speed advantage or total cost; Codex cost was unavailable.')]),
  ], 2),
  n('Banner', { tone: 'warning', title: 'Claude results are an interrupted experiment', description: '27 of 30 runs hit quota, including two renderable partial outputs. All 27 are excluded from aggregates. The remaining three runs cannot support a three-condition comparison.' }),
  section('Preservation and reproducibility', 'Original outputs are kept unchanged.', [text('This HTML embeds all 70 screenshots, so it can be reopened or shared as a single file. It is generated from the saved summary and visual review. The raw runs remain in the local eval archive. Model metadata was not pinned; that is a requirement for a future repeat.')]),
])
const next = stack([
  n('Banner', { tone: 'info', title: 'Next milestone: make themeability visible', description: 'Show that one component system can express three identities while preserving layout, readability and cross-platform consistency.' }),
  section('The theme demo', 'The same dashboard and form, taken through four demonstrations.', [grid([
    card('01 / Three identities', 'One structure, three distinct expressions', [text('Apply three parameter sets to the same dashboard and form. Compare colour, typography, shape and depth in light and dark.')]),
    card('02 / Density with consequences', 'Show more than tighter padding', [text('Demonstrate how density changes table rows, fields, spacing and the amount of useful content visible. Inspect the narrow layout too.')]),
    card('03 / Export beyond the demo', 'Prove that the output travels', [text('Export CSS, DTCG tokens and native theme data. Open an exported theme in a separate example and verify its appearance.')]),
  ])]),
  card('04 / A 60-second walkthrough', 'The reviewable outcome', [text('Record the identity switch, density change and exported result. Pair the recording with the validated theme files and screenshots so the claims can be checked.')]),
  section('Keep the evidence honest', 'Follow-ups for a later benchmark, alongside the product work.', [md('- Pin the model and repeat samples.\n- Enable screenshot inspection inside the agent sandbox.\n- Add explicit requirement and interaction checks.\n- Rerun Claude under a fresh stamp when quota is available.\n- Keep the current outputs as the baseline.')]),
])
const spec = { version: 1, title: 'DNA / Evidence report', root: n('Stack', { gap: '2xl', padding: 'lg' }, [
  n('PageHeader', { eyebrow: 'DNA / RESEARCH NOTE 01', title: 'A design system an agent can follow.', description: 'Ten briefs. Three ways to build. The results, the screens and the limits of what we learned. 15 October 2026.', sections: [
    { id: 'overview', label: 'Overview' }, { id: 'screens', label: 'Screens', count: 70 }, { id: 'method', label: 'Method & limits' }, { id: 'next', label: 'What comes next' },
  ] }, [overview, stack([n('Tabs', { label: 'Screenshot mode', variant: 'index', tabs: [{ id: 'light', label: 'Light', icon: 'sun' }, { id: 'dark', label: 'Dark', icon: 'moon' }, { id: 'phone', label: 'Phone', icon: 'phone' }] }, galleryPanels)]), method, next]),
]) }
const issues = validateScreen(spec)
if (issues.length) throw new Error(JSON.stringify(issues, null, 2))
await mkdir(out, { recursive: true })
await writeFile(resolve(out, 'report.screen.json'), JSON.stringify(spec, null, 2))
let html = await previewHtml({ spec, file: 'DNA · Evidence report · October 2026', mode: 'light', show: 'web' })
// Enhance only the report's declared evidence links. Blob URLs allow the full
// image to open in another tab without a server or a data-URL navigation.
const enhancement = `<script>
const reportImages = ${JSON.stringify(assets)};
const imageUrls = new Map();
function enhanceEvidenceLinks() {
  document.querySelectorAll('a[href^="#image-"]').forEach(link => {
    const key = link.getAttribute('href').slice(7);
    if (!reportImages[key]) return;
    if (!imageUrls.has(key)) {
      const bytes = Uint8Array.from(atob(reportImages[key]), char => char.charCodeAt(0));
      imageUrls.set(key, URL.createObjectURL(new Blob([bytes], { type: 'image/png' })));
    }
    const img = document.createElement('img');
    img.src = imageUrls.get(key);
    img.alt = link.textContent.replace('Open ', '').replace(' at full size', '');
    img.loading = 'lazy';
    img.className = 'w-full rounded-md';
    link.classList.add('flex-col', 'items-start', 'gap-sm');
    link.prepend(img);
    link.href = imageUrls.get(key);
  });
}
new MutationObserver(enhanceEvidenceLinks).observe(document.getElementById('root'), { childList: true, subtree: true });
enhanceEvidenceLinks();
</script>`
html = html.replace('</body>', `${enhancement}</body>`).replace('<title>DNA preview:', '<title>')
await writeFile(resolve(out, 'index.html'), html)
console.log(`Validated report spec. Embedded ${Object.keys(assets).length} original screenshots.\n${resolve(out, 'index.html')}`)
