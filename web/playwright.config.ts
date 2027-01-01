import { defineConfig, devices } from '@playwright/test';

// Browser tests at phone size (#29): WebKit on an iPhone, as the owner's phone (Chrome on iOS is WebKit), against the
// made-up dev server. `npm run e2e`; `npx playwright install webkit` once. Files end .e2e.ts, so Vitest skips them.
const port = 3419;
export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  timeout: 90_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [{ name: 'iphone', use: { ...devices['iPhone 13'] } }],
  webServer: {
    command: `next dev --port ${port}`,
    // Made-up data only; the growth profile answers slowly, as cluster-notebook can, so the loading state shows.
    env: { MADE_UP_DATA: '1', MADE_UP_SLOW_MS: '3000' },
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
