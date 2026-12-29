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
import { createSessionNotifier, registerSessionSockets } from './realtime/session-events.js';

export interface ServerDependencies {
  prisma: PrismaClient;
  logger: Logger;
  config: Pick<Env, 'ALLOWED_ORIGINS' | 'COOKIE_SECURE'>;
}

/** Connects every part of the API. The caller decides when to start listening. */
export function createHttpServer({ prisma, logger, config }: ServerDependencies): {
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

  const app = createApp({ prisma, logger, config, authService });
  const server = createServer(app);
  io.attach(server);

  return { app, server, io };
}
