import { createHash, randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { AppError } from '../../lib/errors.js';
import type { AuthRepository } from './auth.repository.js';
import type { LoginInput } from './auth.schema.js';
import type { AuthContext, PublicUser, SessionNotifier } from './auth.types.js';

const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

interface LoginResult {
  user: PublicUser;
  token: string;
  expiresAt: Date;
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

const notLoggedIn = () => new AppError(401, 'UNAUTHENTICATED', 'Please log in');

export function createAuthService(repository: AuthRepository, notifier: SessionNotifier) {
  // Checked when the username is unknown, so response time does not reveal which usernames exist.
  const decoyHash = hash(randomBytes(16));

  return {
    async login(
      { username, password }: LoginInput,
      browser: { userAgent: string | undefined; currentToken: string | undefined },
    ): Promise<LoginResult> {
      const found = await repository.findUserForLogin(username);
      const passwordMatches = await verify(found?.passwordHash ?? (await decoyHash), password);
      if (!found || !passwordMatches) {
        throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect username or password');
      }

      const token = randomBytes(32).toString('base64url');
      const now = new Date();
      const expiresAt = new Date(now.getTime() + SESSION_LIFETIME_MS);
      const revoked = await repository.replaceSession(
        {
          userId: found.id,
          tokenHash: hashToken(token),
          userAgent: browser.userAgent?.slice(0, 512),
          expiresAt,
        },
        now,
        browser.currentToken && hashToken(browser.currentToken),
      );

      // Only after the transaction has been saved, so nobody is logged out by a failed login.
      if (revoked?.reason === 'REPLACED') notifier.replaced(revoked.id, now);
      else if (revoked) notifier.ended(revoked.id);

      const { passwordHash: _, ...user } = found;
      return { user, token, expiresAt };
    },

    async authenticate(token: string | undefined): Promise<AuthContext> {
      const session = token ? await repository.findSession(hashToken(token)) : null;
      if (!session) throw notLoggedIn();
      if (session.revokedReason === 'REPLACED') {
        throw new AppError(
          401,
          'SESSION_REPLACED',
          'You have been logged out because your account was logged in from another browser',
          { details: { replacedAt: session.revokedAt } },
        );
      }
      if (session.revokedAt || session.expiresAt <= new Date()) throw notLoggedIn();
      return { sessionId: session.id, user: session.user };
    },

    async logout(token: string | undefined): Promise<void> {
      if (!token) return;
      const sessionId = await repository.endSession(hashToken(token), new Date());
      if (sessionId) notifier.ended(sessionId);
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
