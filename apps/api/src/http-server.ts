import { createServer, type Server as HttpServer } from 'node:http';
import type { Express } from 'express';
import { Server as SocketServer } from 'socket.io';
import { createApp } from './app.js';
import type { Env } from './config/env.js';
import type { Logger } from './lib/logger.js';
import type { PrismaClient } from './lib/prisma.js';
import { isTrustedOrigin } from './middleware/check-origin.js';
import { createAuthRepository } from './modules/auth/auth.repository.js';
import { createAuthService } from './modules/auth/auth.service.js';
import { createCategoryRepository } from './modules/categories/category.repository.js';
import { createCategoryService } from './modules/categories/category.service.js';
import { createEventRepository } from './modules/events/event.repository.js';
import { createEventService } from './modules/events/event.service.js';
import { createUserRepository } from './modules/users/user.repository.js';
import { createSessionNotifier, registerSessionSockets } from './realtime/session-events.js';
import { createStorage } from './storage/create-storage.js';
import type { Storage } from './storage/storage.js';

export interface ServerDependencies {
  prisma: PrismaClient;
  logger: Logger;
  config: Pick<
    Env,
    | 'ALLOWED_ORIGINS'
    | 'COOKIE_SECURE'
    | 'PHOTO_STORAGE'
    | 'TRUSTED_PROXIES'
    | 'UPLOAD_DIR'
    | 'WEB_DIR'
  >;
  /** Defaults to the storage chosen in the settings. */
  storage?: Storage;
}

/** Connects every part of the API. The caller decides when to start listening. */
export function createHttpServer({
  prisma,
  logger,
  config,
  storage = createStorage(config, prisma),
}: ServerDependencies): {
  app: Express;
  server: HttpServer;
  io: SocketServer;
} {
  const io = new SocketServer({
    serveClient: false,
    allowRequest: (req, done) => done(null, isTrustedOrigin(req, config.ALLOWED_ORIGINS)),
  });
  const authService = createAuthService(createAuthRepository(prisma), createSessionNotifier(io));
  registerSessionSockets(io, authService, logger);

  const categoryService = createCategoryService(createCategoryRepository(prisma));
  const eventService = createEventService({
    repository: createEventRepository(prisma),
    categoryService,
    storage,
    logger,
  });

  const app = createApp({
    prisma,
    logger,
    config,
    authService,
    categoryService,
    eventService,
    userRepository: createUserRepository(prisma),
    storage,
  });
  const server = createServer(app);
  io.attach(server);

  return { app, server, io };
}
