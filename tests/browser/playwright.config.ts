import { cpus } from 'node:os'
import { defineConfig, devices } from '@playwright/test'

const origin = 'http://localhost:4173'

export default defineConfig({
  testMatch: '*.pw.ts',
  fullyParallel: true,
  // Playwright's default, half the logical CPUs, but at most 6 to bound the memory use.
  workers: Math.min(6, Math.max(1, Math.floor(cpus().length / 2))),
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: origin, trace: 'retain-on-failure' },
  webServer: { command: 'bun server.ts', url: `${origin}/core.html`, reuseExistingServer: false },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
})
