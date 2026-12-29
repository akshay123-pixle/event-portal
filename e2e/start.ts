import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import pg from 'pg';

/** Builds the web app, prepares the test database, then runs the server. Starts in apps/api. */
const require = createRequire(import.meta.url);
const run = (args: string[], cwd?: string) => {
  const { status } = spawnSync(process.execPath, args, { stdio: 'inherit', cwd });
  if (status !== 0) process.exit(status ?? 1);
};

const databaseUrl = process.env.DATABASE_URL ?? '';
if (!new URL(databaseUrl).pathname.endsWith('_e2e_test')) {
  throw new Error(
    'Browser tests delete data, so they only run on a database ending in "_e2e_test"',
  );
}

run([path.resolve('../../node_modules/vite/bin/vite.js'), 'build'], '../web');
run([require.resolve('prisma/build/index.js'), 'migrate', 'deploy']);

// Start every run with the same data, so events left by earlier runs cannot fill the first page.
const client = new pg.Client(databaseUrl);
await client.connect();
await client.query('TRUNCATE events, categories, sessions CASCADE');
await client.end();
run(['--import', 'tsx', 'prisma/seed.ts']);

const { register } = (await import('tsx/esm/api')) as { register: () => void };
register();
await import(new URL('../apps/api/src/server.ts', import.meta.url).href);
