import { ReporterDescription, defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import { loadEnv } from './config/env.loader';
import { AUTH_FILE } from './config/paths';
import { TimeoutManager } from './config/timeout.manager';

loadEnv();

const timeouts = TimeoutManager.current();
const baseURL = process.env.BASE_URL;

const testDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: ['steps/**/*.ts', 'tests/fixtures/**/*.ts'],
});

const FRESH_SESSION = /@fresh-session/;

const extentReporter: ReporterDescription = ['./src/reporters/extent-reporter.ts', {
  outputFile: 'playwright-report/extent-report.html',
  reportTitle: 'AQX Trader Automation Report',
  projectName: 'AQX Trader',
  author: 'QA Automation Team',
  systemInfo: { Environment: TimeoutManager.environment() },
}];

const reporter: ReporterDescription[] = [
  [process.env.CI ? 'dot' : 'list'],
  ['html', { open: 'never' }],
  extentReporter,
  ...(process.env.CI ? [['junit', { outputFile: 'results/junit.xml' }] as ReporterDescription] : []),
];

export default defineConfig({
  testDir,
  globalSetup: './config/global-setup.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  timeout: timeouts.testBudget,
  expect: { timeout: timeouts.assertion },
  reporter,
  use: {
    baseURL,
    browserName: 'chromium',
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
      grepInvert: FRESH_SESSION,
      use: { storageState: AUTH_FILE },
    },
    {
      name: 'chromium-fresh-session',
      dependencies: ['chromium'],
      grep: FRESH_SESSION,
      use: { storageState: { cookies: [], origins: [] } },
    },
  ],
});
