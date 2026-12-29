import { hash } from '@node-rs/argon2';
import { createHttpServer } from '../src/http-server.js';
import { createLogger } from '../src/lib/logger.js';
import { createPrismaClient, type PrismaClient } from '../src/lib/prisma.js';

export function createTestPrisma(): PrismaClient {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL is not set');
  return createPrismaClient(url);
}

export function createTestServer(prisma: PrismaClient) {
  return createHttpServer({
    prisma,
    logger: createLogger({ LOG_LEVEL: 'silent', NODE_ENV: 'test' }),
    config: { ALLOWED_ORIGINS: ['http://localhost:5173'], COOKIE_SECURE: false },
  });
}

export const PASSWORD = 'correct horse battery';
const passwordHash = hash(PASSWORD);

export async function createTestUser(
  prisma: PrismaClient,
  username: string,
  role: 'USER' | 'ADMIN' = 'USER',
) {
  return prisma.user.create({
    data: { username, name: username, role, passwordHash: await passwordHash },
  });
}

export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRaw`TRUNCATE users, sessions, categories, events, event_media CASCADE`;
}
