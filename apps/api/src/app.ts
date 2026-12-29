import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { Env } from './config/env.js';
import type { Logger } from './lib/logger.js';
import type { PrismaClient } from './lib/prisma.js';
import { checkOrigin } from './middleware/check-origin.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFound } from './middleware/not-found.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import type { AuthService } from './modules/auth/auth.service.js';
import { healthRoutes } from './modules/health/health.routes.js';

export interface AppDependencies {
  prisma: PrismaClient;
  logger: Logger;
  config: Pick<Env, 'ALLOWED_ORIGINS' | 'COOKIE_SECURE'>;
  authService: AuthService;
}

/** Builds the app without starting it, so tests can use it directly. */
export function createApp({ prisma, logger, config, authService }: AppDependencies): Express {
  const app = express();

  app.use(pinoHttp({ logger }));
  app.use(helmet());
  app.use(checkOrigin(config.ALLOWED_ORIGINS));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/v1/health', healthRoutes(prisma));
  app.use('/api/v1/auth', authRoutes(authService, config.COOKIE_SECURE));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
