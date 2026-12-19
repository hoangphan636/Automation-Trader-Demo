import { defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import { loadEnv } from './config/env.loader';
import { TimeoutManager } from './config/timeout.manager';

loadEnv();

const timeouts = TimeoutManager.current();
const baseURL = process.env.BASE_URL;

const testDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: ['steps/**/*.ts', 'tests/fixtures/**/*.ts'],
});

const authFile = 'storage-state/user.json';

const extentReporter: [string, object] = ['./src/reporters/extent-reporter.ts', {
  outputFile: 'playwright-report/extent-report.html',
  reportTitle: 'AQX Trader Automation Report',
  projectName: 'AQX Trader',
  author: 'QA Automation Team',
}];

export default defineConfig({
  testDir,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  timeout: timeouts.testBudget,
  expect: { timeout: timeouts.assertion },
  reporter: process.env.CI
    ? [['dot'], ['html', { open: 'never' }], ['junit', { outputFile: 'results/junit.xml' }], extentReporter]
    : [['list'], ['html', { open: 'never' }], extentReporter],
  use: {
    baseURL,
    actionTimeout: timeouts.action,
    navigationTimeout: timeouts.navigation,
    viewport: { width: 1600, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testDir: 'tests/setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      dependencies: ['setup'],
      testIgnore: /.*\.setup\.ts/,
      grepInvert: /@fresh-session/,
      use: { browserName: 'chromium', storageState: authFile },
    },
    {
      name: 'chromium-fresh-session',
      dependencies: ['chromium'],
      grep: /@fresh-session/,
      use: { browserName: 'chromium', storageState: { cookies: [], origins: [] } },
    },
  ],
});
