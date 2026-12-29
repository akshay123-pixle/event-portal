import type { RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors.js';

/** Replaces the request body with the validated version, or reports each invalid field. */
export function validateBody(schema: z.ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error);
      throw new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields', {
        fields: fieldErrors,
      });
    }
    req.body = result.data;
    next();
  };
}
