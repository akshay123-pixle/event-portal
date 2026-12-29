import type { Request } from 'express';
import { rateLimit, type Options } from 'express-rate-limit';
import { AppError } from '../lib/errors.js';

const WINDOW_MS = 15 * 60 * 1000;
export const MAX_FAILURES_PER_USERNAME = 5;
export const MAX_FAILURES_PER_IP = 20;

/** Counts failed logins only. Counts are kept in memory, which suits a single server. */
function failedLoginLimit(options: Partial<Options>) {
  return rateLimit({
    windowMs: WINDOW_MS,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(
        new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many login attempts. Please try again later.'),
      );
    },
    ...options,
  });
}

/** Slows down one address guessing many accounts. */
export const limitByIp = () => failedLoginLimit({ limit: MAX_FAILURES_PER_IP });

/** Slows down many addresses guessing one account. Must run after the body is validated. */
export const limitByUsername = () =>
  failedLoginLimit({
    limit: MAX_FAILURES_PER_USERNAME,
    keyGenerator: (req: Request) => (req.body as { username: string }).username,
  });
