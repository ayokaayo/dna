// Rebuild controlled density previews and a separate exported-theme consumer.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateScreen } from '../../../packages/contracts/src/index.ts'
import { checkTheme } from '../../../packages/tokens/build/studio.ts'
import { previewHtml } from '../../../packages/preview/src/index.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '../../..')
const out = resolve(here, 'generated')
const require = createRequire(new URL('../../../packages/preview/package.json', import.meta.url))
const { build } = require('esbuild')
const read = async file => JSON.parse(await readFile(file, 'utf8'))
await mkdir(out, { recursive: true })
const base = await read(resolve(here, '../orbit.theme.json'))
const manifest = []
for (const density of [0.75, 1, 1.25]) {
  const theme = structuredClone(base)
  theme.space.density = density
  assert.deepEqual({ ...theme, space: base.space }, base)
  const check = checkTheme(theme)
  assert.ok(check.ok)
  await writeFile(resolve(out, `density-${density}.theme.json`), JSON.stringify(theme, null, 2))
  for (const screen of ['dashboard', 'form']) {
    const spec = await read(resolve(here, `../demo/${screen}.json`))
    assert.deepEqual(validateScreen(spec), [])
    for (const mode of ['light', 'dark']) {
      const key = `density-${density}-${screen}-${mode}`
      await writeFile(resolve(out, `${key}.html`), await previewHtml({ spec, theme, mode, show: 'both', file: `Orbit / density ${density} / ${screen} / ${mode}` }))
      manifest.push({ key, density, screen, mode, contrastChecks: check.contrast.checks })
    }
  }
}
execFileSync('pnpm', ['exec', 'dna', 'theme', 'export', 'examples/themes/orbit.theme.json', '--out', resolve(out, 'export')], { cwd: repo, stdio: 'inherit' })
assert.deepEqual(validateScreen(await read(resolve(here, '../../screens/account-settings.json'))), [])
const built = await build({
  entryPoints: [resolve(here, 'consumer.tsx')], absWorkingDir: resolve(repo, 'packages/preview'),
  nodePaths: [resolve(repo, 'packages/preview/node_modules')], bundle: true, format: 'iife', target: 'es2022',
  minify: true, write: false, metafile: true, jsx: 'automatic',
  resolveExtensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.jsx', '.json'],
  mainFields: ['browser', 'module', 'main'], alias: { 'react-native': 'react-native-web', 'expo-blur': resolve(repo, 'packages/preview/src/blur.web.tsx') },
  loader: { '.js': 'jsx' }, define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false', global: 'globalThis' }, legalComments: 'none',
})
const inputs = Object.keys(built.metafile.inputs)
assert.ok(inputs.some(p => p.endsWith('export/native.json')))
assert.ok(!inputs.some(p => /tokens\/build|preview\/src\/page/.test(p)), 'Consumer must not include the generator or preview runtime')
await writeFile(resolve(out, 'consumer.js'), built.outputFiles[0].text)
await writeFile(resolve(out, 'consumer-inputs.json'), JSON.stringify(inputs, null, 2))
await copyFile(require.resolve('@dna/web/styles.css'), resolve(out, 'components.css'))
await writeFile(resolve(out, 'consumer.html'), `<!doctype html><html lang="en" data-dna-theme="orbit" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Exported Orbit consumer</title><link rel="stylesheet" href="components.css"><link rel="stylesheet" href="export/theme.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap"></head><body><div id="root"></div><script src="consumer.js"></script></body></html>`)
await writeFile(resolve(out, 'manifest.json'), JSON.stringify(manifest, null, 2))
console.log('Built 12 controlled density previews and standalone export consumer')
