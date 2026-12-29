import { Router } from 'express';
import type { PrismaClient } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';

export function healthRoutes(prisma: PrismaClient): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (err) {
      req.log.error({ err }, 'Database health check failed');
      throw new AppError(503, 'DATABASE_UNAVAILABLE', 'The database is not reachable');
    }
    res.json({ data: { status: 'ok' } });
  });

  return router;
}
