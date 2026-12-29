import type { RequestHandler } from 'express';
import { z } from 'zod';
import { AppError, type FieldErrors } from '../lib/errors.js';

export const invalidFields = (fields: FieldErrors) =>
  new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields', { fields });

/** Returns the validated value, or reports what is wrong with each field. */
export function validate<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value ?? {});
  if (!result.success) throw invalidFields(z.flattenError(result.error).fieldErrors as FieldErrors);
  return result.data;
}

/** Replaces the request body with the validated version. */
export function validateBody(schema: z.ZodType): RequestHandler {
  return (req, _res, next) => {
    req.body = validate(schema, req.body);
    next();
  };
}

/** An id that is not a UUID cannot exist, so it gets the same answer as an unknown one. */
export function readId(params: { id?: unknown }): string {
  const result = z.uuid().safeParse(params.id);
  if (!result.success) throw new AppError(404, 'NOT_FOUND', 'Not found');
  return result.data;
}
