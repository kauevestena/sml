import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173/str/',
    ...devices['Desktop Chrome'],
    viewport: { width: 1152, height: 648 },
  },
  webServer: {
    command: 'npm run build && npm run preview -- --strictPort',
    url: 'http://localhost:4173/str/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
