import { existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '..');
const envFile = path.join(root, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const API_PORT = 4100;
const WEB_PORT = 5273;
const web = `http://localhost:${WEB_PORT}`;

// Tests add and delete events, so they use a database of their own.
const database = new URL(process.env.TEST_DATABASE_URL ?? '');
database.pathname = '/event_portal_e2e_test';
process.env.E2E_DATABASE_URL = database.href;

const apiEnv = {
  NODE_ENV: 'test',
  LOG_LEVEL: 'error',
  PORT: String(API_PORT),
  DATABASE_URL: database.href,
  ALLOWED_ORIGINS: web,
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
    baseURL: web,
    timezoneId: 'Asia/Kolkata',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'], testIgnore: 'two-browsers.spec.ts' },
    { name: 'webkit', use: devices['Desktop Safari'], testIgnore: 'two-browsers.spec.ts' },
    // Starts both browsers itself.
    { name: 'two browsers', testMatch: 'two-browsers.spec.ts' },
  ],
  webServer: [
    {
      command: 'node ../../e2e/start-api.ts',
      cwd: path.join(root, 'apps/api'),
      env: apiEnv,
      url: `http://localhost:${API_PORT}/api/v1/health`,
      timeout: 90_000,
    },
    {
      // The built app, as a reviewer would run it. It can also run next to the development server.
      command:
        'node ../../node_modules/vite/bin/vite.js build && node ../../node_modules/vite/bin/vite.js preview',
      cwd: path.join(root, 'apps/web'),
      env: { API_URL: `http://localhost:${API_PORT}`, WEB_PORT: String(WEB_PORT) },
      url: web,
    },
  ],
});
