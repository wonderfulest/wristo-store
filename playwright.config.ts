import { defineConfig } from 'playwright/test'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'

// Playwright clears outputDir on startup. Always give it a fresh leaf directory.
const root = fileURLToPath(new URL('../generated/product-qa/', import.meta.url))
const run = process.env.WRISTO_QA_RUN ??= `web-${new Date().toISOString().replace(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}`
if (!/^[a-zA-Z0-9_-]+$/.test(run)) throw new Error('Invalid WRISTO_QA_RUN')
const runDir = `${root}${run}`
const browserName = process.env.WRISTO_QA_BROWSER || 'chromium'
if (browserName !== 'chromium' && browserName !== 'webkit' && browserName !== 'firefox') {
  throw new Error('Invalid WRISTO_QA_BROWSER')
}
const evidence = `${runDir}/${browserName === 'chromium' ? 'web' : browserName}`
if (process.env.TEST_WORKER_INDEX === undefined && existsSync(evidence)) {
  throw new Error('WRISTO_QA_RUN already exists. Use a new name to preserve earlier evidence.')
}

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.spec.ts',
  outputDir: `${evidence}/artifacts`,
  reporter: [['list'], ['json', { outputFile: `${evidence}/results.json` }]],
  workers: 1,
  forbidOnly: true,
  timeout: 45_000,
  expect: { timeout: 6_000 },
  use: {
    browserName,
    serviceWorkers: 'block',
    contextOptions: { reducedMotion: 'reduce' },
    screenshot: 'only-on-failure',
    actionTimeout: 8_000,
    viewport: { width: 1440, height: 900 },
  },
})
