import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, expect, test } from '@playwright/test'

const EXTENSION = fileURLToPath(new URL('../../dist/extension', import.meta.url))

test('with the extension installed the example is the same, and the only button is the real one', async ({ baseURL }) => {
  const profile = mkdtempSync(join(tmpdir(), 'nahual-site-'))
  const browser = process.env.NAHUAL_BROWSER
  const context = await chromium.launchPersistentContext(profile, {
    ...(browser ? { executablePath: browser } : { channel: 'chromium' }),
    viewport: { width: 1440, height: 900 },
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
  })
  try {
    if (!context.serviceWorkers().length) await context.waitForEvent('serviceworker')
    const page = await context.newPage()
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(String(error)))
    await page.goto(baseURL!)
    const file = page.locator('.files li').first()
    const before = (await file.textContent())!
    await expect(file).not.toHaveText(before, { timeout: 12_000 })
    const picture = page.locator('[data-live] img').first()
    await picture.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await page.waitForFunction(() => 'nahualDemo' in globalThis)
    await picture.hover()
    await expect(page.locator('nahual-ui')).toHaveCount(1)
    await page.waitForTimeout(500)
    await expect(page.locator('nahual-ui')).toHaveCount(1)
    expect(errors).toEqual([])
  } finally {
    await context.close()
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
  }
})
