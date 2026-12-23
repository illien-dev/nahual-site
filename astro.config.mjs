import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'astro/config'

const { site } = JSON.parse(readFileSync('./src/site.json', 'utf8'))
/** The script that runs before the page is painted. */
const first = `sha256-${createHash('sha256').update(readFileSync('./src/scripts/first.js')).digest('base64')}`

export default defineConfig({
  site,
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'always' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  security: {
    csp: {
      directives: ["default-src 'self'", "img-src 'self' blob: data:", "connect-src 'self' blob: data:", "base-uri 'none'", "form-action 'none'", "object-src 'none'"],
      scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'"], hashes: [first] },
      styleDirective: { resources: ["'self'"] },
    },
  },
})
