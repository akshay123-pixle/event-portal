import type { Request, RequestHandler } from 'express';
import type { Role } from '../generated/prisma/enums.js';
import { AppError } from '../lib/errors.js';
import type { AuthService } from '../modules/auth/auth.service.js';
import type { AuthContext } from '../modules/auth/auth.types.js';
import { readSessionToken } from '../modules/auth/session-cookie.js';

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthContext;
  }
}

/** Checks the session in the database on every request, so a replaced login stops at once. */
export function requireAuth(authService: AuthService): RequestHandler {
  return async (req, _res, next) => {
    req.auth = await authService.authenticate(readSessionToken(req));
    next();
  };
}

/** The logged-in user. Only for routes behind requireAuth. */
export function currentAuth(req: Request): AuthContext {
  if (!req.auth) throw new Error('currentAuth was used on a route without requireAuth');
  return req.auth;
}

export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    if (currentAuth(req).user.role !== role) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this');
    }
    next();
  };
}
