import { defineConfig } from '@playwright/test';

// Offline unit tests for the shared helpers: no browser, no BDD generation, no health check.
export default defineConfig({
  testDir: 'tests/unit',
  testMatch: /.*\.unit\.spec\.ts/,
  reporter: 'list',
});
