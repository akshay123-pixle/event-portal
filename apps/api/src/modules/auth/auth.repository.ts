import type { SessionRevokedReason } from '../../generated/prisma/enums.js';
import type { PrismaClient } from '../../lib/prisma.js';

const publicUser = { id: true, username: true, name: true, role: true, timezone: true } as const;

interface NewSession {
  userId: string;
  tokenHash: string;
  userAgent: string | undefined;
  expiresAt: Date;
}

export interface RevokedSession {
  id: string;
  reason: SessionRevokedReason;
}

export function createAuthRepository(prisma: PrismaClient) {
  return {
    findUserForLogin(username: string) {
      return prisma.user.findUnique({
        where: { username },
        select: { ...publicUser, passwordHash: true },
      });
    },

    findSession(tokenHash: string) {
      return prisma.session.findUnique({
        where: { tokenHash },
        select: {
          id: true,
          expiresAt: true,
          revokedAt: true,
          revokedReason: true,
          user: { select: publicUser },
        },
      });
    },

    /**
     * Ends the user's active session and starts a new one. Locking the user row makes logins that
     * arrive at the same moment take turns, so exactly one session stays active.
     */
    replaceSession(
      session: NewSession,
      now: Date,
      currentTokenHash: string | undefined,
    ): Promise<RevokedSession | undefined> {
      return prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM users WHERE id = ${session.userId}::uuid FOR UPDATE`;

        const active = await tx.session.findFirst({
          where: { userId: session.userId, revokedAt: null },
          select: { id: true, tokenHash: true },
        });
        let revoked: RevokedSession | undefined;
        if (active) {
          // Logging in again from the same browser is not a login from another browser.
          const reason = active.tokenHash === currentTokenHash ? 'LOGOUT' : 'REPLACED';
          await tx.session.update({
            where: { id: active.id },
            data: { revokedAt: now, revokedReason: reason },
          });
          revoked = { id: active.id, reason };
        }

        await tx.session.create({ data: session });
        return revoked;
      });
    },

    /** Returns the session's id, or undefined if it was already over. */
    async endSession(tokenHash: string, now: Date): Promise<string | undefined> {
      const [ended] = await prisma.session.updateManyAndReturn({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: now, revokedReason: 'LOGOUT' },
        select: { id: true },
      });
      return ended?.id;
    },
  };
}

export type AuthRepository = ReturnType<typeof createAuthRepository>;
