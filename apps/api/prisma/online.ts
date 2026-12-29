import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { loadEnv } from '../src/config/env.js';
import { createPrismaClient } from '../src/lib/prisma.js';

/**
 * Prepares the online database from this computer, so the server itself can start quickly.
 * With --reset it first deletes everything, which brings back the original demo data.
 */
const env = loadEnv();
if (env.PHOTO_STORAGE !== 'database') {
  throw new Error(
    'PHOTO_STORAGE must be "database". Is this the settings file of the online site?',
  );
}

function run(...args: string[]) {
  const { status } = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}

run(createRequire(import.meta.url).resolve('prisma/build/index.js'), 'migrate', 'deploy');

if (process.argv.includes('--reset')) {
  const prisma = createPrismaClient(env.DATABASE_URL);
  await prisma.$executeRaw`TRUNCATE users, sessions, categories, events, event_media, stored_files`;
  await prisma.$disconnect();
  console.log('Everything was deleted.');
}

run('--import', 'tsx', 'prisma/seed.ts');
