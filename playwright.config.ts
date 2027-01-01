import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests',
  testMatch: process.env['INTEGRATION'] ? ['**/live.spec.ts','**/authenticated-workspace.spec.ts','**/authenticated-regression.spec.ts'] : ['**/inbox.spec.ts','**/workspace.spec.ts'],
  workers: 1,
  retries: 0,
  // Wide viewport and multi-panel interaction checks can exceed 25 seconds on CI.
  timeout: 60000,
  expect: { timeout: 12000 },
  use: {
    baseURL: 'http://127.0.0.1:4193',
    viewport: { width: 1400, height: 925 },
    launchOptions: { executablePath: process.env['CHROMIUM'], ...(process.env['INTEGRATION'] ? { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] } : {}) },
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
