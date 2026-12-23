/**
 * Builds the demo from the extension next to this folder and leaves it in `public/demo/`, which is committed: the site
 * is built and published without the extension at hand. Run it after changing the extension: `npm run sync`.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const EXTENSION = '../extension/src'
const BUILT = '../dist/extension'
if (!existsSync(`${BUILT}/codec.wasm`)) throw new Error('Build the extension first: cargo xtask build')
const { build, transform } = createRequire(new URL('../../package.json', import.meta.url))('esbuild')

const css = async (...files) => (await transform(files.map((file) => readFileSync(file, 'utf8')).join('\n'), { loader: 'css', minify: true })).code.trim()
const styles = { name: 'styles', setup: ({ onLoad }) => onLoad({ filter: /\.css$/ }, async ({ path }) => ({ contents: await css(path), loader: 'text' })) }
/** The example of the page has to reach inside the button. For everyone else, the extension included, it stays closed. */
const open = {
  name: 'open',
  setup: ({ onLoad }) =>
    onLoad({ filter: /ui[\\/]ui\.ts$/ }, ({ path }) => {
      const code = readFileSync(path, 'utf8')
      const closed = "const root = host.attachShadow({ mode: 'closed' })"
      if (!code.includes(closed)) throw new Error('ui.ts no longer closes its shadow root like this')
      const open = "const root = (globalThis.nahualDemo.root = host.attachShadow({ mode: 'open' }))\nObject.defineProperty(host, 'shadowRoot', { value: null })"
      return { contents: code.replace(closed, open), loader: 'ts' }
    }),
}
/** The clipboard takes pixels, so the extension does not compress what goes there. Here it becomes a file, as in a download. */
const compressed = {
  name: 'compressed',
  setup: ({ onLoad }) =>
    onLoad({ filter: /encode\.worker\.ts$/ }, ({ path }) => {
      const code = readFileSync(path, 'utf8')
      if (!code.includes("copy && png === 0 ? 'stored' : 'png'")) throw new Error('encode.worker.ts no longer chooses its PNG like this')
      return { contents: code.replace("copy && png === 0 ? 'stored' : 'png'", "'png'"), loader: 'ts' }
    }),
}
const D = 'nahualDemo'
const files = {}
async function bundle(name, entry, define, plugins = []) {
  const { outputFiles } = await build({ entryPoints: [entry], bundle: true, minify: true, write: false, format: 'iife', target: 'es2024', legalComments: 'none', define, plugins: [...plugins, styles], logLevel: 'warning' })
  files[name] = outputFiles[0].contents
}
await Promise.all([
  bundle('browser', 'demo/browser.ts', {}),
  bundle('worker', `${EXTENSION}/worker/worker.ts`, { chrome: `${D}.worker`, self: `${D}.self`, 'navigator.clipboard': `${D}.clipboard` }),
  bundle('content.js', `${EXTENSION}/content/content.ts`, { chrome: `${D}.page` }),
  bundle('ui.js', `${EXTENSION}/ui/ui.ts`, { chrome: `${D}.page`, 'navigator.clipboard': `${D}.clipboard` }, [open]),
  bundle('engine.js', `${EXTENSION}/engine/engine.ts`, { 'navigator.serviceWorker': `${D}.container`, Worker: `${D}.Worker`, close: `${D}.close` }),
  bundle('encode.js', `${EXTENSION}/engine/encode.worker.ts`, {}, [compressed]),
  bundle('make.js', 'demo/make.ts', {}),
])
{
  const { outputFiles } = await build({ entryPoints: [`${EXTENSION}/popup/popup.ts`], bundle: true, minify: true, write: false, format: 'esm', target: 'es2024', define: { chrome: `parent.${D}.page` }, logLevel: 'warning' })
  files['popup.js'] = outputFiles[0].contents
}
files['demo.js'] = Buffer.concat([files.browser, files.worker, files['content.js']])
delete files.browser
// It may arrive when the demo has already left, because the real extension is here.
files['ui.js'] = Buffer.concat([Buffer.from('if(globalThis.nahual){'), files['ui.js'], Buffer.from('}')])
delete files.worker
// A folder of its own: Cloudflare sends `popup.html` to `popup/`, where it would not find its styles nor its program.
files['popup/index.html'] = Buffer.from(readFileSync(`${EXTENSION}/popup/popup.html`, 'utf8').replace('"page.css"', '"../page.css"').replace('"popup.js"', '"../popup.js"'))
files['page.css'] = readFileSync(`${BUILT}/page.css`)
files['codec.wasm'] = readFileSync(`${BUILT}/codec.wasm`)

// The colors, the slider and the logo of the site are those of the extension. Here the logo also wakes under the pointer.
const awake = readFileSync(`${EXTENSION}/shared/logo.css`, 'utf8').replace('.awake {', ':is(.awake, :is(a, button, .wakes):is(:hover, :focus-visible) > .logo) {')
writeFileSync('src/extension.css', ['palette', 'slider'].map((name) => readFileSync(`${EXTENSION}/shared/${name}.css`, 'utf8')).join('\n') + awake)

// The name of the folder changes with its content, so browsers can keep the files forever.
const hash = createHash('sha256')
for (const name of Object.keys(files).sort()) hash.update(name).update(files[name])
const folder = `/demo/${hash.digest('hex').slice(0, 8)}/`
rmSync('public/demo', { recursive: true, force: true })
mkdirSync(`public${folder}popup`, { recursive: true })
for (const [name, content] of Object.entries(files)) writeFileSync(`public${folder}${name}`, content)
writeFileSync('src/demo.json', `${JSON.stringify({ folder, version: JSON.parse(readFileSync('../package.json', 'utf8')).version })}\n`)
for (const name of Object.keys(files).sort()) console.log(`${String(files[name].length).padStart(7)} ${name}`)
