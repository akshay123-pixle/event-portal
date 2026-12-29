import { loadEnv } from './config/env.js';
import { createHttpServer } from './http-server.js';
import { createLogger } from './lib/logger.js';
import { createPrismaClient } from './lib/prisma.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

const env = loadEnv();
const logger = createLogger(env);
const prisma = createPrismaClient(env.DATABASE_URL);
const { server, io } = createHttpServer({ prisma, logger, config: env });

server.on('error', (err) => {
  logger.fatal({ err }, 'Server failed');
  process.exit(1);
});

server.listen(env.PORT, () => {
  logger.info(`Event Portal is listening on http://localhost:${env.PORT}`);
});

let stopping = false;

/** Finishes the requests in progress before closing the database connection. */
function shutdown(signal: string): void {
  if (stopping) return;
  stopping = true;
  logger.info({ signal }, 'Shutting down');
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
  // Closing Socket.IO also closes the HTTP server.
  void io
    .close()
    .then(() => prisma.$disconnect())
    .finally(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
