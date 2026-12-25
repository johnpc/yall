import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

const testDir = defineBddConfig({
  features: 'e2e/features/**/*.feature',
  steps: ['e2e/steps/**/*.ts', 'e2e/support/fixtures.ts'],
});

const PORT = 5180;

/** Acceptance tests run the whole app on an in-memory backend (e2e/fake): no AWS, nothing shared. */
export default defineConfig({
  testDir,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A test that fails without a code change has a bug to fix, not a retry to win: see AGENTS.md.
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, video: process.env.VIDEO ? 'on' : 'off' },
  projects: [{ name: 'phone', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    env: { E2E_FAKE: '1' },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
});
