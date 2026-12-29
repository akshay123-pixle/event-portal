import type { ErrorRequestHandler } from 'express';
import { AppError } from '../lib/errors.js';

/** Errors raised by Express itself, such as malformed JSON or an oversized body. */
function fromExpress(err: unknown): AppError | undefined {
  if (!(err instanceof Error) || !('status' in err) || typeof err.status !== 'number') return;
  if (err.status < 400 || err.status >= 500) return;
  if (err.status === 413) return new AppError(413, 'PAYLOAD_TOO_LARGE', 'The request is too large');
  return new AppError(err.status, 'BAD_REQUEST', 'The request could not be read');
}

// Express recognises an error handler by its four parameters.
export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const known = err instanceof AppError ? err : fromExpress(err);
  if (!known) req.log.error({ err }, 'Unhandled error');

  const { status, code, message, extra } =
    known ?? new AppError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
  res.status(status).json({ error: { code, message, ...extra } });
};
