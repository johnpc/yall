import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

const testDir = defineBddConfig({
  features: 'e2e/features/**/*.feature',
  steps: ['e2e/steps/**/*.ts', 'e2e/support/fixtures.ts'],
});

/** Acceptance tests run on the local Gen 3 stack in Docker, no AWS account. Start it first: `npm run local`. */
export default defineConfig({
  testDir,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    video: process.env.VIDEO ? 'on' : 'off',
  },
  projects: [{ name: 'phone', use: { ...devices['Pixel 7'] } }],
});
