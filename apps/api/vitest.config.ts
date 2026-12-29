import { defineConfig } from 'vitest/config';
import { TEST_WORKERS } from './tests/test-database.js';

export default defineConfig({
  test: {
    globalSetup: './tests/global-setup.ts',
    include: ['tests/**/*.test.ts'],
    maxWorkers: TEST_WORKERS,
    testTimeout: 15_000,
  },
});
