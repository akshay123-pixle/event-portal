import type { PrismaClient } from '../lib/prisma.js';
import { type Storage, UPLOADS_PATH } from './storage.js';

/** Every photo is saved as WebP under a random name. Nothing else is worth a query. */
const FILE_PATH = /^\/([0-9a-f-]{36}\.webp)$/;

/** Keeps files in PostgreSQL, for hosts that delete local files on every restart. */
export function createDatabaseStorage(prisma: PrismaClient): Storage {
  return {
    async save(key, content) {
      await prisma.storedFile.create({ data: { key, content: new Uint8Array(content) } });
      return `${UPLOADS_PATH}/${key}`;
    },
    async remove(key) {
      await prisma.storedFile.deleteMany({ where: { key } });
    },
    async serve(req, res, next) {
      const key = FILE_PATH.exec(req.path)?.[1];
      const isRead = req.method === 'GET' || req.method === 'HEAD';
      const file = key && isRead && (await prisma.storedFile.findUnique({ where: { key } }));
      if (!file) {
        next();
        return;
      }
      // File names are random and never reused, so browsers can keep photos for good.
      res.set('Cache-Control', 'public, max-age=31536000, immutable');
      res.type('webp').send(Buffer.from(file.content));
    },
  };
}
