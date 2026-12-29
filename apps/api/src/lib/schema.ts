import { z } from 'zod';

/** PostgreSQL text cannot hold a null character, so refuse it before it reaches a query. */
export const text = (requiredMessage: string) =>
  z
    .string(requiredMessage)
    .refine((value) => !value.includes('\0'), 'Contains a character that is not allowed')
    .trim()
    .min(1, requiredMessage);

export const pagination = {
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
};

export interface Page {
  page: number;
  limit: number;
}

export const pageMeta = ({ page, limit }: Page, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});
