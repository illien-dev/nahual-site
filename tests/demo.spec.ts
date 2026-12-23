import { expect, type Page, test } from '@playwright/test'
import sizes from '../src/sizes.json' with { type: 'json' }

const button = (page: Page, name: string | RegExp) => page.locator('nahual-ui').getByRole('button', { name })
/** What the visitor makes with the real button shows up in a corner. */
const dock = (page: Page) => page.locator('.dock')

/** Rests the pointer on the first picture that the visitor can try. */
async function point(page: Page) {
  const picture = page.locator('[data-live] img').first()
  await picture.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await page.waitForFunction(() => 'nahualDemo' in globalThis)
  const { x, y, width, height } = (await picture.boundingBox())!
  await page.mouse.move(x + width / 2, y + height - 40, { steps: 4 })
  await expect(button(page, /^Copy as/)).toBeVisible()
}

/** The files of the example in the order they have been in, from now on. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const list = document.querySelector('.files')!
    const seen: string[] = ((globalThis as never as { seen: string[] }).seen = [])
    new MutationObserver(() => {
      const first = list.firstElementChild!.querySelector('span')!.textContent!
      if (seen.at(-1) !== first) seen.push(first)
    }).observe(list, { childList: true })
  })
const seen = (page: Page) => page.evaluate(() => (globalThis as never as { seen: string[] }).seen)

test('the example goes round without end', async ({ page }) => {
  await page.clock.install()
  await page.goto('/')
  await watch(page)
  const round = ['fox.webp', 'owl.png', 'fox.ico', 'hare.png']
  await page.clock.runFor(110_000)
  const files = await seen(page)
  expect(files.length).toBeGreaterThan(12)
  expect(files).toEqual(files.map((_, i) => round[i % 4]))
})

test('its files weigh what the extension makes them weigh', async ({ page }) => {
  await page.goto('/')
  const real = await page.evaluate(async (folder) => {
    await new Promise((done) => document.head.append(Object.assign(document.createElement('script'), { src: `${folder}make.js`, onload: done })))
    const { make } = (globalThis as never as { nahualMake: { make(source: Blob, fmt: string): Promise<Blob> } }).nahualMake
    const get = async (name: string) => (await fetch(`/art/${name}`)).blob()
    const [fox, owl, hare] = await Promise.all(['fox.avif', 'owl.jpg', 'hare.webp'].map(get))
    const weigh = async (source: Blob, fmt: string) => (await make(source, fmt)).size
    return {
      'fox.avif': fox!.size,
      'fox.png': await weigh(fox!, 'PNG'),
      'fox.webp': await weigh(fox!, 'WebP'),
      'fox.ico': await weigh(fox!, 'ICO'),
      'owl.jpg': owl!.size,
      'owl.png': await weigh(owl!, 'PNG'),
      'hare.png': await weigh(hare!, 'PNG'),
    }
  }, await page.locator('[data-live]').getAttribute('data-live'))
  expect(sizes).toEqual(real)
})

test('the movement stops when it is asked to, and stays so', async ({ page }) => {
  const running = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length)
  await page.goto('/')
  await expect.poll(running).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Stop the movement' }).first().click()
  await page.waitForTimeout(1500)
  await watch(page)
  expect(await running()).toBe(0)
  await page.waitForTimeout(5000)
  expect(await seen(page)).toEqual([])
  await page.reload()
  expect(await running()).toBe(0)
  await page.getByRole('button', { name: 'Start the movement' }).first().click()
  await expect.poll(running).toBeGreaterThan(0)
})

test('what is chosen in the settings is what the button does, and the example leaves', async ({ page }) => {
  await page.goto('/')
  const settings = page.locator('.settings')
  await settings.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await settings.getByRole('button', { name: 'AVIF' }).click()
  await settings.getByRole('button', { name: 'Bottom left' }).click()
  const [photo, bar] = [settings.locator('.photo'), settings.locator('.photo .bar')]
  const left = async () => {
    const [a, b] = [(await photo.boundingBox())!, (await bar.boundingBox())!]
    return [b.x - a.x < 20, a.y + a.height - b.y - b.height < 20, await bar.textContent()]
  }
  await expect.poll(left).toEqual([true, true, 'AVIF'])
  await page.waitForTimeout(3000)
  expect(await left()).toEqual([true, true, 'AVIF'])
})

test('the real button copies the picture and shows the file', async ({ page }) => {
  await page.goto('/')
  await point(page)
  await button(page, 'Copy as PNG').click()
  await expect(page.locator('nahual-ui').getByRole('status')).toHaveText('Copied as PNG')
  await expect(dock(page)).toContainText('raccoon.png')
  await expect(dock(page)).toContainText(/\d KB/)
  await expect(dock(page)).toBeHidden({ timeout: 6000 })
})

test('it tells what a file is when its name lies', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.truth')).toContainText('raccoon.jpg')
  await point(page)
  await button(page, 'More formats and quality').click()
  await expect(page.locator('nahual-ui').locator('.head')).toContainText('Original WebP')
})

test('a finger works as the pointer', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  const page = await context.newPage()
  await page.goto('/formats/')
  await page.waitForFunction(() => 'nahualDemo' in globalThis)
  await page.getByRole('img', { name: /fox/ }).tap()
  await button(page, 'Copy as PNG').tap()
  await expect(dock(page)).toContainText('fox.png')
  await context.close()
})

for (const [fmt, name] of [['AVIF', 'avif'], ['ICO', 'ico'], ['TIFF', 'tif']] as const)
  test(`the panel makes a real ${fmt}`, async ({ page }) => {
    await page.goto('/')
    await point(page)
    await button(page, 'More formats and quality').click()
    await button(page, fmt).click()
    await expect(page.locator('nahual-ui').locator('.size strong')).toHaveText(/\d (KB|MB)/)
    await button(page, `Copy ${fmt}`).click()
    await expect(dock(page)).toContainText(`raccoon.${name}`)
  })

test('downloading saves the file', async ({ page }) => {
  await page.goto('/')
  await point(page)
  const download = page.waitForEvent('download')
  await button(page, /^Download as/).click()
  expect((await download).suggestedFilename()).toBe('raccoon.png')
  await expect(dock(page)).toContainText('raccoon.png')
})

test('the comparison weighs what it makes', async ({ page }) => {
  await page.goto('/')
  const compare = page.locator('[data-compare]')
  await compare.scrollIntoViewIfNeeded()
  const size = compare.locator('[data-size]')
  await compare.getByRole('button', { name: 'WebP' }).click()
  await expect(size).toHaveText(/^\d+ KB$/)
  await expect(compare.locator('[data-ratio]')).toContainText('smaller')
  const first = Number.parseInt((await size.textContent())!)
  await compare.getByRole('slider', { name: 'Quality' }).focus()
  for (let i = 0; i < 6; i++) await page.keyboard.press('PageDown')
  await expect.poll(async () => Number.parseInt((await size.textContent())!)).toBeLessThan(first)
})

test('the installer wakes up', async ({ page }) => {
  await page.goto('/install/')
  const installer = page.locator('[data-installer]')
  await installer.scrollIntoViewIfNeeded()
  await installer.getByRole('button', { name: 'Install' }).click()
  await expect(installer.getByText('All set')).toBeVisible()
  await expect(installer.locator('.tile')).toHaveClass(/awake/)
})

test('the pieces of the demo are controls of their own', async ({ page }) => {
  for (const path of ['/', '/formats/', '/install/']) {
    await page.goto(path)
    expect(await page.locator('select, input, textarea, progress, meter, dialog').count(), path).toBe(0)
  }
})
