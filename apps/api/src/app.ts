import express, { type Express } from 'express';
import { pinoHttp } from 'pino-http';
import type { Env } from './config/env.js';
import type { Logger } from './lib/logger.js';
import type { PrismaClient } from './lib/prisma.js';
import { requireAuth } from './middleware/auth.js';
import { checkOrigin } from './middleware/check-origin.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFound } from './middleware/not-found.js';
import { securityHeaders } from './middleware/security-headers.js';
import { webApp } from './middleware/web-app.js';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import type { AuthService } from './modules/auth/auth.service.js';
import { createCategoryController } from './modules/categories/category.controller.js';
import type { CategoryService } from './modules/categories/category.service.js';
import { createEventController } from './modules/events/event.controller.js';
import { eventRoutes } from './modules/events/event.routes.js';
import type { EventService } from './modules/events/event.service.js';
import { healthRoutes } from './modules/health/health.routes.js';
import type { UserRepository } from './modules/users/user.repository.js';
import { userRoutes } from './modules/users/user.routes.js';
import { UPLOADS_PATH } from './storage/local-storage.js';

export interface AppDependencies {
  prisma: PrismaClient;
  logger: Logger;
  config: Pick<Env, 'ALLOWED_ORIGINS' | 'COOKIE_SECURE' | 'UPLOAD_DIR' | 'WEB_DIR'>;
  authService: AuthService;
  categoryService: CategoryService;
  eventService: EventService;
  userRepository: UserRepository;
}

/** Builds the app without starting it, so tests can use it directly. */
export function createApp(deps: AppDependencies): Express {
  const { config } = deps;
  const app = express();
  const events = createEventController(deps.eventService);
  const categories = createCategoryController(deps.categoryService);
  const loggedIn = requireAuth(deps.authService);

  // Health checks repeat every few seconds and would hide everything else.
  const autoLogging = { ignore: (req: { url?: string }) => req.url === '/api/v1/health' };
  app.use(pinoHttp({ logger: deps.logger, autoLogging }));
  app.use(securityHeaders(config.COOKIE_SECURE));
  // File names are random and never reused, so browsers can keep photos for good.
  app.use(
    UPLOADS_PATH,
    express.static(config.UPLOAD_DIR, { index: false, immutable: true, maxAge: '1y' }),
  );

  app.use(checkOrigin(config.ALLOWED_ORIGINS));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/v1/health', healthRoutes(deps.prisma));
  app.use('/api/v1/auth', authRoutes(deps.authService, config.COOKIE_SECURE));
  app.use('/api/v1/users', loggedIn, userRoutes(deps.userRepository));
  app.use('/api/v1/events', loggedIn, eventRoutes(events));
  app.get('/api/v1/categories', loggedIn, categories.list);
  app.use('/api/v1/admin', loggedIn, adminRoutes(events, categories));

  app.use(webApp(config.WEB_DIR));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
