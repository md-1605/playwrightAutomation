import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * Central configuration for the framework.
 * Two projects are defined:
 *   - "ui"  : browser-driven Page Object Model tests against the Angular client app
 *   - "api" : pure HTTP tests against the backend REST API (no browser)
 *
 * Run everything:      npx playwright test
 * Run only UI suite:   npx playwright test --project=ui
 * Run only API suite:  npx playwright test --project=api
 */
export default defineConfig({
  testDir: './tests',
  timeout: 30 * 1000,
  expect: { timeout: 5000 },
  // This suite authenticates as a single shared test account (the practice
  // site offers no per-test data isolation short of registering a fresh
  // account per test). Cart and order state live server-side against that
  // one account, so parallel workers racing to add/remove/checkout the
  // same cart produce genuine cross-test flakiness, not just slow CI —
  // confirmed live (a cart-count assertion flaked because a sibling test
  // running concurrently had already added the same product). Running
  // serially trades some wall-clock time for a suite that is actually
  // deterministic against shared backend state.
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'test-results/junit-report.xml' }],
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'ui',
      testDir: './tests/ui',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.UI_BASE_URL,
      },
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: process.env.API_BASE_URL,
      },
    },
  ],
});