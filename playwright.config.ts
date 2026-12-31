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
  webServer: [
    { command: 'node tests/serve.mjs', url: 'http://127.0.0.1:4193', reuseExistingServer: false },
    ...(process.env['INTEGRATION'] ? [] : [{
      command: 'node tests/serve-preview.mjs',
      url: 'http://127.0.0.1:4194',
      reuseExistingServer: false,
      timeout: 180000,
      stdout: 'pipe' as const,
      stderr: 'pipe' as const,
    }]),
  ],
});
