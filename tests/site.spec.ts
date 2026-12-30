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

for (const path of ['/', '/formats/', '/install/'])
  test(`the ears of the logos on ${path} hide in the face while they sleep`, async ({ page }) => {
    await page.goto(path)
    await page.waitForTimeout(1200)
    const logos = await page.evaluate(() =>
      [...document.querySelectorAll<SVGElement>('.logo')].filter((logo) => logo.checkVisibility()).map((logo) => {
        const ear = logo.querySelector('.ear')!
        const half = ear.previousElementSibling!
        const settle = () => logo.getAnimations({ subtree: true }).forEach((animation) => animation.finish())
        logo.classList.add('awake')
        settle()
        const above = () => (half.getBoundingClientRect().top - ear.getBoundingClientRect().top) / logo.getBoundingClientRect().height
        const awake = above()
        logo.classList.remove('awake')
        const goes = ear.getAnimations().some((animation) => (animation as CSSTransition).transitionProperty === 'scale')
        settle()
        const [face, hidden] = [half, ear].map((part) => part.getBoundingClientRect())
        const out = Math.max(face!.left - hidden!.left, face!.top - hidden!.top, hidden!.right - face!.right, hidden!.bottom - face!.bottom)
        return { awake: awake > 0.05, goes, hidden: out < 0.1 }
      }),
    )
    expect(logos.length).toBeGreaterThan(0)
    expect(logos).toEqual(logos.map(() => ({ awake: true, goes: true, hidden: true })))
  })

test('the two eyes of the big logo follow the pointer at once', async ({ page }) => {
  await page.goto('/')
  const big = page.locator('.big')
  await big.evaluate((logo) => logo.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await expect(big).toHaveClass(/awake/)
  await page.waitForTimeout(1200)
  const { x, y, width, height } = (await big.boundingBox())!
  await page.mouse.move(x - 200, y + height / 2)
  await page.waitForTimeout(1200)
  await big.evaluate((logo) => {
    const eyes = [logo.querySelector('.l circle')!, logo.querySelector('.slit')!]
    const at = () => eyes.map((eye) => eye.getBoundingClientRect()).map((box) => box.x + box.width / 2)
    const start = at()
    const seen: number[][] = []
    Object.assign(window, { seen })
    const look = () => {
      seen.push(at().map((now, i) => now - start[i]!))
      requestAnimationFrame(look)
    }
    look()
  })
  // It never stops for long, as a hand does.
  for (let i = 0; i <= 40; i++) {
    await page.mouse.move(x - 200 + ((width + 400) * i) / 40, y + height / 2)
    await page.waitForTimeout(16)
  }
  await page.waitForTimeout(1000)
  const seen = await page.evaluate(() => (window as unknown as { seen: [number, number][] }).seen)
  expect(Math.max(...seen.map(([left]) => left))).toBeGreaterThan(15)
  expect(Math.max(...seen.map(([left, right]) => Math.abs(left - right)))).toBeLessThan(0.5)
})

test('going to another page is one movement', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => addEventListener('pageswap', (event) => sessionStorage.setItem('swap', String(!!event.viewTransition))))
  await page.getByRole('navigation').first().getByRole('link', { name: 'Formats' }).click()
  await expect(page).toHaveURL(/\/formats\/$/)
  expect(await page.evaluate(() => sessionStorage.getItem('swap'))).toBe('true')
})

test('the mark of the current page slides under the words of the header', async ({ page }) => {
  await page.addInitScript(() =>
    addEventListener('pagereveal', async (event) => {
      if (!event.viewTransition) return
      await event.viewTransition.ready
      const moves = document.getAnimations().filter((a) => (a.effect as KeyframeEffect).pseudoElement?.startsWith('::view-transition'))
      const at = (end: boolean) => {
        for (const move of moves) {
          move.pause()
          move.currentTime = end ? (move.effect!.getComputedTiming().endTime as number) - 0.01 : 0
        }
        return ['here', 'word-1', 'word-2', 'word-3'].map((name) => {
          const { transform, zIndex } = getComputedStyle(document.documentElement, `::view-transition-group(${name})`)
          return { x: Math.round(new DOMMatrix(transform).e), zIndex: Number(zIndex) }
        })
      }
      Object.assign(globalThis, { seen: [at(false), at(true)] })
      for (const move of moves) move.finish()
    }),
  )
  await page.goto('/privacy/')
  await page.getByRole('banner').getByRole('link', { name: 'Formats' }).click()
  const seen = await (await page.waitForFunction(() => (globalThis as any).seen as { x: number; zIndex: number }[][] | undefined)).jsonValue()
  const [[mark, ...words], [last, ...still]] = seen as [{ x: number; zIndex: number }[], { x: number; zIndex: number }[]]
  expect(mark!.x - last!.x).toBeGreaterThan(100)
  expect(still).toEqual(words)
  for (const word of words) expect(word.zIndex).toBeGreaterThan(mark!.zIndex)
})

test('the header changes at once with the language', async ({ page }) => {
  await page.addInitScript(() =>
    addEventListener('pagereveal', async (event) => {
      if (!event.viewTransition) return
      await event.viewTransition.ready
      const parts = document.getAnimations().map((a) => (a.effect as KeyframeEffect).pseudoElement).filter((part) => part?.startsWith('::view-transition'))
      const old = ['top', 'here', 'word-1'].map((name) => getComputedStyle(document.documentElement, `::view-transition-old(${name})`).opacity)
      Object.assign(globalThis, { seen: { moving: parts.filter((part) => !part!.includes('(root)')), old } })
    }),
  )
  await page.goto('/formats/')
  for (const language of ['Español', 'English']) {
    await page.getByRole('banner').getByRole('link', { name: language }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', language === 'English' ? 'en' : 'es')
    const seen = await page.waitForFunction(() => (globalThis as any).seen as unknown)
    expect(await seen.jsonValue(), language).toEqual({ moving: [], old: ['0', '0', '0'] })
  }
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

test('the figure of the background changes, also without a graphics card', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => unknown
    Object.assign(HTMLCanvasElement.prototype, { getContext(...args: unknown[]) { return args[0] === 'webgl' ? null : get.apply(this, args) } })
  })
  const drawing = () => page.locator('.figure').evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  for (const path of ['/', '/install/', '/privacy/']) {
    await page.goto(path)
    await expect(page.locator('.figure'), path).toBeVisible()
    const before = await drawing()
    await expect.poll(drawing, path).not.toBe(before)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.figure')).toBeVisible()
  const before = await drawing()
  expect(before.length, 'it is there, and still').toBeGreaterThan(3000)
  await page.waitForTimeout(500)
  expect(await drawing()).toBe(before)
})

for (const width of [1200, 1440, 1920])
  test(`nothing covers the eyes of the figure at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const path of ['/', '/es/']) {
      await page.goto(path)
      await page.waitForTimeout(1200)
      const over = await page.evaluate(() => {
        const { x, y, width } = document.querySelector('.face')!.getBoundingClientRect()
        const [cx, cy, r] = [x + width / 2, y + width / 2, width / 2]
        const eyes = { left: cx - r * 0.55, right: cx + r * 0.55, top: cy - r * 0.2, bottom: cy + r * 0.2 }
        const text = document.createRange()
        text.selectNodeContents(document.querySelector('h1')!)
        const things = [...text.getClientRects(), ...[...document.querySelectorAll('.top, .pics, .folder, .lede')].map((el) => el.getBoundingClientRect())]
        return things.filter((b) => b.left < eyes.right && b.right > eyes.left && b.top < eyes.bottom && b.bottom > eyes.top).length
      })
      expect(over, path).toBe(0)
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
  const moved = globSync('**/*.html', { cwd: dist }).filter((file) => !/(^|[\\/])(index|404)\.html$/.test(file))
  // Except the file that Google Search Console looks for, which has a rule of its own to stay where it is.
  expect(moved).toEqual(['google2e07f5dd637fe47d.html'])
  expect(readFileSync(`${dist}/_redirects`, 'utf8')).toContain('\n/google2e07f5dd637fe47d.html /google2e07f5dd637fe47d/ 200\n')
})
