import type { Server } from 'socket.io';
import { AppError } from '../lib/errors.js';
import type { Logger } from '../lib/logger.js';
import type { AuthService } from '../modules/auth/auth.service.js';
import type { SessionNotifier } from '../modules/auth/auth.types.js';
import { readSessionToken } from '../modules/auth/session-cookie.js';

/** Every tab of one browser shares a session, so each session has its own room. */
const roomFor = (sessionId: string) => `session:${sessionId}`;

export function createSessionNotifier(io: Server): SessionNotifier {
  return {
    replaced(sessionId, at) {
      const room = io.in(roomFor(sessionId));
      room.emit('session:replaced', { replacedAt: at.toISOString() });
      room.disconnectSockets();
    },
    ended(sessionId) {
      io.in(roomFor(sessionId)).disconnectSockets();
    },
  };
}

/** Sockets log in with the same cookie as API requests. */
export function registerSessionSockets(io: Server, authService: AuthService, logger: Logger): void {
  io.use((socket, next) => {
    authService.authenticate(readSessionToken(socket.request)).then(
      ({ sessionId }) => {
        void socket.join(roomFor(sessionId));
        next();
      },
      (err: unknown) => {
        if (!(err instanceof AppError)) logger.error({ err }, 'Socket login failed');
        const known = err instanceof AppError ? err : undefined;
        next(
          Object.assign(new Error(known?.code ?? 'INTERNAL_ERROR'), {
            data: { code: known?.code ?? 'INTERNAL_ERROR', details: known?.extra.details },
          }),
        );
      },
    );
  });

  io.on('connection', (socket) => {
    // The session may have been replaced between the check above and joining the room.
    authService.authenticate(readSessionToken(socket.request)).catch((err: unknown) => {
      if (err instanceof AppError && err.code === 'SESSION_REPLACED') {
        socket.emit('session:replaced', err.extra.details);
      }
      socket.disconnect();
    });
  });
}
