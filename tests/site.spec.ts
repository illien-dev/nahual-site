import { globSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, type Page, test } from '@playwright/test'

const PAGES = {
  '/': 'Copy any image in any format',
  '/formats/': 'Nine formats, one picture',
  '/install/': 'Install Nahual',
  '/privacy/': 'Your images stay with you',
  '/es/': 'Copia cualquier imagen en cualquier formato',
  '/es/formatos/': 'Nueve formatos, una imagen',
  '/es/instalar/': 'Instalar Nahual',
  '/es/privacidad/': 'Tus imágenes se quedan contigo',
}
const { site, store } = JSON.parse(readFileSync(new URL('../src/site.json', import.meta.url), 'utf8')) as { site: string; store: string }

/** Whatever goes wrong while a page is open. */
function watch(page: Page) {
  const problems: string[] = []
  page.on('console', (message) => /error|warning/.test(message.type()) && problems.push(message.text()))
  page.on('pageerror', (error) => problems.push(String(error)))
  page.on('response', (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`))
  return problems
}

for (const [path, title] of Object.entries(PAGES))
  test(`${path} says what it is and leads everywhere`, async ({ page, request }) => {
    const problems = watch(page)
    await page.goto(path)
    const spanish = path.startsWith('/es/')
    await expect(page.locator('html')).toHaveAttribute('lang', spanish ? 'es' : 'en')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title)
    expect((await page.locator('meta[name=description]').getAttribute('content'))!.length).toBeGreaterThan(50)
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', site + path)
    const alternates = await page.locator('link[rel=alternate][hreflang]').evaluateAll((links) => links.map((l) => [l.getAttribute('hreflang'), (l as HTMLLinkElement).href]))
    expect(alternates.map(([lang]) => lang).sort()).toEqual(['en', 'es', 'x-default'])
    const hrefs = await page.locator('a[href]').evaluateAll((links) => [...new Set(links.map((l) => (l as HTMLAnchorElement).href.split('#')[0]!))])
    expect(hrefs).toContain(store)
    // The person knows that it is an extension, and of which browser.
    const add = page.getByRole('banner').getByRole('link', { name: spanish ? 'Añadir a Chrome' : 'Add to Chrome' })
    await expect(add.locator('use')).toHaveAttribute('href', '#chrome')
    for (const href of hrefs.filter((href) => href.startsWith('http://localhost'))) expect((await request.get(href)).status(), href).toBe(200)
    expect(problems).toEqual([])
  })

for (const width of [360, 768, 1440, 1920])
  test(`nothing sticks out at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const path of Object.keys(PAGES)) {
      await page.goto(path)
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width)
    }
  })

test('a browser in Spanish gets Spanish, unless the person chooses English', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'es-MX' })
  const page = await context.newPage()
  await page.goto('/')
  await expect(page).toHaveURL(/\/es\/$/)
  await page.getByRole('banner').getByRole('link', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await context.close()
})

test('going to another page is one movement', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => addEventListener('pageswap', (event) => sessionStorage.setItem('swap', String(!!event.viewTransition))))
  await page.getByRole('navigation').first().getByRole('link', { name: 'Formats' }).click()
  await expect(page).toHaveURL(/\/formats\/$/)
  expect(await page.evaluate(() => sessionStorage.getItem('swap'))).toBe('true')
})

test('without animations everything is there and still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of ['/', '/formats/', '/install/']) {
    await page.goto(path)
    await page.waitForTimeout(300)
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && (a.effect?.getComputedTiming().duration as number) > 1).length), path).toBe(0)
    expect(await page.evaluate(() => [...document.querySelectorAll('main h1, main h2, main p')].filter((el) => !el.closest('[hidden]') && !el.checkVisibility({ opacityProperty: true })).map((el) => el.textContent)), path).toEqual([])
  }
})

test('without scripts the texts and links are there', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  for (const [path, title] of Object.entries(PAGES)) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
  await context.close()
})

test('a page that does not exist helps to go back', async ({ page }) => {
  await page.goto('/nothing/')
  await expect(page.getByRole('main').getByRole('link').first()).toHaveAttribute('href', /^\/(es\/)?$/)
})

test('the first visit is light, and nobody else hears about it', async ({ page }) => {
  const seen: { url: string; size: number }[] = []
  // The antivirus of this computer adds its own.
  await page.route(/kaspersky/, (route) => route.abort())
  page.on('response', async (response) => seen.push({ url: response.url(), size: (await response.body().catch(() => Buffer.alloc(0))).length }))
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  expect(seen.filter(({ url }) => !/^(http:\/\/localhost|blob:|data:)/.test(url))).toEqual([])
  expect(seen.filter(({ url }) => url.endsWith('.wasm')), 'the converter waits until it is needed').toEqual([])
  const once = [...new Map(seen.map(({ url, size }) => [url, size]))]
  const sum = (kind: RegExp) => once.filter(([url]) => kind.test(new URL(url).pathname)).reduce((n, [, size]) => n + size, 0)
  expect(sum(/\/$/), 'the page with its styles').toBeLessThan(80_000)
  expect(sum(/\.js$/), 'scripts').toBeLessThan(60_000)
  expect(sum(/\.woff2$/), 'letters').toBeLessThan(16_000)
  expect(sum(/\/art\//), 'pictures').toBeLessThan(180_000)
})

test('Cloudflare moves no page to another address, which would break what it loads', () => {
  const dist = fileURLToPath(new URL('../dist', import.meta.url))
  expect(globSync('**/*.html', { cwd: dist }).filter((file) => !/(^|[\\/])(index|404)\.html$/.test(file))).toEqual([])
})
