import type { Request, Response } from 'express';
import { currentAuth } from '../../middleware/auth.js';
import type { LoginInput } from './auth.schema.js';
import type { AuthService } from './auth.service.js';
import { clearSessionCookie, readSessionToken, setSessionCookie } from './session-cookie.js';

export function createAuthController(authService: AuthService, cookieSecure: boolean) {
  return {
    login: async (req: Request, res: Response) => {
      const { user, token, expiresAt } = await authService.login(req.body as LoginInput, {
        userAgent: req.get('user-agent'),
        currentToken: readSessionToken(req),
      });
      setSessionCookie(res, token, expiresAt, cookieSecure);
      res.json({ data: { user } });
    },

    /** Always succeeds, even if the session is already over. */
    logout: async (req: Request, res: Response) => {
      await authService.logout(readSessionToken(req));
      clearSessionCookie(res, cookieSecure);
      res.status(204).end();
    },

    me: (req: Request, res: Response) => {
      res.json({ data: { user: currentAuth(req).user } });
    },
  };
}
