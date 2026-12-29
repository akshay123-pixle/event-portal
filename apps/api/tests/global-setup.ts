import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { promisify } from 'node:util';
import { TEST_WORKERS, testDatabaseUrl } from './test-database.js';

/** Creates the test databases if needed and applies the migrations. */
export default async function setup(): Promise<void> {
  const envFile = new URL('../../../.env', import.meta.url);
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  // Run Prisma through Node, because .cmd launchers fail on Windows paths containing "&".
  const prismaCli = createRequire(import.meta.url).resolve('prisma/build/index.js');
  await Promise.all(
    Array.from({ length: TEST_WORKERS }, (_, index) =>
      promisify(execFile)(process.execPath, [prismaCli, 'migrate', 'deploy'], {
        env: { ...process.env, DATABASE_URL: testDatabaseUrl(index + 1) },
      }),
    ),
  );
}
