import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { hash } from '@node-rs/argon2';
import { createHttpServer } from '../src/http-server.js';
import { testDatabaseUrl } from './test-database.js';
import { createLogger } from '../src/lib/logger.js';
import { createPrismaClient, type PrismaClient } from '../src/lib/prisma.js';
import type { Storage } from '../src/storage/storage.js';

export function createTestPrisma(): PrismaClient {
  return createPrismaClient(testDatabaseUrl(Number(process.env.VITEST_POOL_ID)));
}

export const uploadDir = mkdtempSync(path.join(tmpdir(), 'event-portal-test-'));
export const webDir = mkdtempSync(path.join(tmpdir(), 'event-portal-web-'));

export function createTestServer(
  prisma: PrismaClient,
  { storage, ...config }: { storage?: Storage; TRUSTED_PROXIES?: number } = {},
) {
  return createHttpServer({
    prisma,
    logger: createLogger({ LOG_LEVEL: 'silent', NODE_ENV: 'test' }),
    config: {
      ALLOWED_ORIGINS: ['http://localhost:5173'],
      COOKIE_SECURE: false,
      PHOTO_STORAGE: 'folder',
      TRUSTED_PROXIES: 0,
      UPLOAD_DIR: uploadDir,
      WEB_DIR: webDir,
      ...config,
    },
    ...(storage && { storage }),
  });
}

export const PASSWORD = 'correct horse battery';
const passwordHash = hash(PASSWORD);

export async function createTestUser(
  prisma: PrismaClient,
  username: string,
  role: 'USER' | 'ADMIN' = 'USER',
  timezone = 'UTC',
) {
  return prisma.user.create({
    data: { username, name: username, role, timezone, passwordHash: await passwordHash },
  });
}

export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRaw`TRUNCATE users, sessions, categories, events, event_media, stored_files CASCADE`;
}
