import { existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '..');
const envFile = path.join(root, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const PORT = 4100;
const site = `http://localhost:${PORT}`;

// Tests add and delete events, so they use a database of their own.
const database = new URL(process.env.TEST_DATABASE_URL ?? '');
database.pathname = '/event_portal_e2e_test';
process.env.E2E_DATABASE_URL = database.href;

const env = {
  NODE_ENV: 'test',
  LOG_LEVEL: 'error',
  PORT: String(PORT),
  DATABASE_URL: database.href,
  ALLOWED_ORIGINS: site,
  COOKIE_SECURE: 'false',
  UPLOAD_DIR: path.join(root, 'e2e/test-results/uploads'),
  SEED_PASSWORD: process.env.SEED_PASSWORD ?? 'Demo@12345',
};

export default defineConfig({
  testDir: '.',
  outputDir: './test-results/output',
  // Each account may only be logged in once, so tests that share accounts must take turns.
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: site,
    timezoneId: 'Asia/Kolkata',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'], testIgnore: 'two-browsers.spec.ts' },
    {
      name: 'webkit',
      // Recording a trace makes every action in WebKit several times slower.
      use: { ...devices['Desktop Safari'], trace: 'off' },
      testIgnore: 'two-browsers.spec.ts',
    },
    // Starts both browsers itself.
    { name: 'two browsers', testMatch: 'two-browsers.spec.ts' },
  ],
  webServer: {
    // The built app at one address, as a reviewer runs it. It can run next to the development servers.
    command: 'node ../../e2e/start.ts',
    cwd: path.join(root, 'apps/api'),
    env,
    url: `${site}/api/v1/health`,
    timeout: 120_000,
  },
});
