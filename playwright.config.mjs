import { defineConfig } from '@playwright/test';

// Smoke test of the built site (npm run build first): npm run test:site
// SITE_URL points the test at a server that is already running; CHROMIUM_PATH uses an installed browser
// instead of the one from "npx playwright install chromium".
const port = 4329;
const server = process.env.SITE_URL ?? `http://localhost:${port}/athena`;

export default defineConfig({
  testDir: 'tests/smoke',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  timeout: 30_000,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  outputDir: 'test-results',
  use: {
    baseURL: `${server}/`,
    contextOptions: { reducedMotion: 'reduce' }, // the tree is drawn at once instead of growing
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 800 } } },
    { name: 'phone', use: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  ],
  webServer: process.env.SITE_URL
    ? undefined
    : { command: `npx astro preview --port ${port}`, url: `${server}/`, reuseExistingServer: false, timeout: 60_000 },
});
