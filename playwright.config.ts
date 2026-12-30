import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests',
  testMatch: process.env['INTEGRATION'] ? '**/live.spec.ts' : '**/inbox.spec.ts',
  workers: 1,
  retries: 0,
  timeout: 25000,
  use: {
    baseURL: 'http://127.0.0.1:4193',
    viewport: { width: 1400, height: 925 },
    launchOptions: { executablePath: process.env['CHROMIUM'] },
  },
  webServer: { command: 'node tests/serve.mjs', url: 'http://127.0.0.1:4193', reuseExistingServer: false },
});
