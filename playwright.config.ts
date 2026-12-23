import { defineConfig } from '@playwright/test'

/** Playwright comes from the repository of the extension, which holds this one. */
export default defineConfig({
  testDir: 'tests',
  timeout: 20_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  workers: 5,
  reporter: 'line',
  use: { baseURL: 'http://localhost:4400', locale: 'en-US', ...(process.env.NAHUAL_BROWSER ? { launchOptions: { executablePath: process.env.NAHUAL_BROWSER } } : { channel: 'chromium' }), viewport: { width: 1440, height: 900 } },
  webServer: { command: 'npx astro preview --port 4400', url: 'http://localhost:4400/', reuseExistingServer: true, stdout: 'ignore' },
})
