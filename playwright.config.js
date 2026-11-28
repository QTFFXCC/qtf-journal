import { defineConfig, devices } from '@playwright/test'
import fs from 'node:fs'

// Uses Playwright's own Chromium when installed (npx playwright install chromium);
// otherwise falls back to a system Chrome (set PW_CHROME to point at another binary).
const systemChrome = process.env.PW_CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(p => fs.existsSync(p))
const launchOptions = systemChrome ? { executablePath: systemChrome, args: ['--no-sandbox'] } : {}

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  fullyParallel: false,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4173', launchOptions, trace: 'retain-on-failure' },
  webServer: { command: 'npm run build && npx vite preview --port 4173 --strictPort', url: 'http://127.0.0.1:4173', reuseExistingServer: true, timeout: 120_000 },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], launchOptions } },
  ],
})
