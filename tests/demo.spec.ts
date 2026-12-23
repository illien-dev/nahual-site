import { expect, type Page, test } from '@playwright/test'

/** The automatic example does not start by itself with this. */
const still = (page: Page) => page.addInitScript(() => sessionStorage.setItem('seen', '1'))
const button = (page: Page, name: string | RegExp) => page.locator('nahual-ui').getByRole('button', { name })
const files = (page: Page) => page.getByRole('list', { name: 'Folder' }).getByRole('listitem')

/** Rests the pointer on the big picture of the first screen. */
async function point(page: Page) {
  const picture = page.locator('[data-stage] img').first()
  await picture.scrollIntoViewIfNeeded()
  await page.waitForFunction(() => 'nahualDemo' in globalThis)
  const { x, y, width, height } = (await picture.boundingBox())!
  await page.mouse.move(x + width / 2, y + height - 40, { steps: 4 })
  await expect(button(page, /^Copy as/)).toBeVisible()
}

test.beforeEach(async ({ page }) => still(page))

test('the real button copies the picture into the folder', async ({ page }) => {
  await page.goto('/')
  await point(page)
  await button(page, 'Copy as PNG').click()
  await expect(page.locator('nahual-ui').getByRole('status')).toHaveText('Copied as PNG')
  await expect(files(page).first()).toContainText(/\.png/)
  await expect(files(page).first()).toContainText(/\d KB/)
})

test('it tells what a file is when its name lies', async ({ page }) => {
  await page.goto('/')
  const owl = page.getByRole('img', { name: 'A purple owl at night' })
  await page.waitForFunction(() => 'nahualDemo' in globalThis)
  await owl.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await owl.hover()
  await button(page, 'More formats and quality').click()
  await expect(page.locator('nahual-ui').locator('.head')).toContainText('Original WebP')
})

test('without a folder on the screen, the file shows up in a corner', async ({ page }) => {
  await page.goto('/formats/')
  await page.waitForFunction(() => 'nahualDemo' in globalThis)
  await page.getByRole('img', { name: /jaguar/ }).hover()
  await button(page, 'Copy as PNG').click()
  await expect(page.locator('.dock')).toContainText('jaguar.png')
  await expect(page.locator('.dock')).toBeHidden({ timeout: 6000 })
})

test('a finger works as the pointer', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  const page = await context.newPage()
  await still(page)
  await page.goto('/')
  await page.waitForFunction(() => 'nahualDemo' in globalThis)
  await page.locator('[data-stage] img').first().tap()
  await button(page, 'Copy as PNG').tap()
  await expect(files(page).first()).toContainText('.png')
  await context.close()
})

test('emptying the folder brings back how to use it', async ({ page }) => {
  await page.goto('/')
  await point(page)
  await button(page, 'Copy as PNG').click()
  await expect(files(page)).toHaveCount(1)
  await page.getByRole('button', { name: 'Empty' }).click()
  await expect(files(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Show me' })).toBeVisible()
})

test('turning the site off and on in the settings works as in the extension', async ({ page }) => {
  await page.goto('/')
  await point(page)
  const toggle = page.frameLocator('iframe[data-settings]').getByRole('switch')
  await page.locator('iframe[data-settings]').scrollIntoViewIfNeeded()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked', 'false')
  await expect(page.locator('nahual-ui')).toHaveCount(0)
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
  await point(page)
})

for (const [fmt, name] of [['AVIF', 'avif'], ['ICO', 'ico'], ['TIFF', 'tif']] as const)
  test(`the panel makes a real ${fmt}`, async ({ page }) => {
    await page.goto('/')
    await point(page)
    await button(page, 'More formats and quality').click()
    await button(page, fmt).click()
    await expect(page.locator('nahual-ui').locator('.size strong')).toHaveText(/\d (KB|MB)/)
    await button(page, `Copy ${fmt}`).click()
    await expect(files(page).first()).toContainText(`.${name}`)
  })

test('downloading saves the file and shows it in the folder', async ({ page }) => {
  await page.goto('/')
  await point(page)
  const download = page.waitForEvent('download')
  await button(page, /^Download as/).click()
  expect((await download).suggestedFilename()).toMatch(/\.png$/)
  await expect(files(page).first()).toContainText('.png')
})

test('the settings are the real ones and move the button', async ({ page }) => {
  await page.goto('/')
  await point(page)
  const before = (await button(page, /^Copy as/).boundingBox())!
  const frame = page.frameLocator('iframe[data-settings]')
  await page.locator('iframe[data-settings]').scrollIntoViewIfNeeded()
  await frame.getByRole('button', { name: 'Bottom left' }).click()
  await expect(frame.getByRole('button', { name: 'Bottom left' })).toHaveAttribute('aria-pressed', 'true')
  await point(page)
  await expect.poll(async () => (await button(page, /^Copy as/).boundingBox())!.x).toBeLessThan(before.x - 100)
})

test('the comparison weighs what it makes', async ({ page }) => {
  await page.goto('/')
  const compare = page.locator('[data-compare]')
  await compare.scrollIntoViewIfNeeded()
  const size = compare.locator('[data-size]')
  await compare.getByRole('button', { name: 'WebP' }).click()
  await expect(size).toHaveText(/^\d+ KB$/)
  const first = Number.parseInt((await size.textContent())!)
  await compare.getByRole('slider', { name: 'Quality' }).focus()
  for (let i = 0; i < 6; i++) await page.keyboard.press('PageDown')
  await expect.poll(async () => Number.parseInt((await size.textContent())!)).toBeLessThan(first)
})

test('the example plays once, and stops when the person takes over', async ({ context }) => {
  const visitor = await context.newPage()
  await visitor.goto('/')
  await expect(files(visitor).first()).toContainText('.jpg', { timeout: 12_000 })
  await visitor.reload()
  await visitor.waitForTimeout(2500)
  await expect(files(visitor)).toHaveCount(0)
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
