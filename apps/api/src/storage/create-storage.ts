import type { Env } from '../config/env.js';
import type { PrismaClient } from '../lib/prisma.js';
import { createDatabaseStorage } from './database-storage.js';
import { createLocalStorage } from './local-storage.js';
import type { Storage } from './storage.js';

export const createStorage = (
  config: Pick<Env, 'PHOTO_STORAGE' | 'UPLOAD_DIR'>,
  prisma: PrismaClient,
): Storage =>
  config.PHOTO_STORAGE === 'database'
    ? createDatabaseStorage(prisma)
    : createLocalStorage(config.UPLOAD_DIR);
