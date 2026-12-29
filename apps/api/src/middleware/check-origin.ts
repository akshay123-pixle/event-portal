import type { IncomingMessage } from 'node:http';
import type { RequestHandler } from 'express';
import { AppError } from '../lib/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Browsers always send Origin on cross-site requests that change data. A missing header means
 * the caller is not a browser page, such as Postman, so there is no session to abuse.
 */
export function isTrustedOrigin(req: IncomingMessage, allowedOrigins: string[]): boolean {
  const { origin, host } = req.headers;
  if (origin === undefined || allowedOrigins.includes(origin)) return true;
  return URL.canParse(origin) && new URL(origin).host === host;
}

/** Stops other websites from using a visitor's session (CSRF). */
export function checkOrigin(allowedOrigins: string[]): RequestHandler {
  return (req, _res, next) => {
    if (!SAFE_METHODS.has(req.method) && !isTrustedOrigin(req, allowedOrigins)) {
      throw new AppError(403, 'ORIGIN_NOT_ALLOWED', 'This request came from an unknown website');
    }
    next();
  };
}
