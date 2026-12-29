import path from 'node:path';
import { z } from 'zod';

const originList = z
  .string()
  .transform((value) => value.split(',').map((origin) => origin.trim()))
  .pipe(z.array(z.url({ protocol: /^https?$/ })));

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  /** Web addresses, besides the API's own, that may send requests that change data. */
  ALLOWED_ORIGINS: originList.default(['http://localhost:5173']),
  /** Keep true on HTTPS. Safari ignores secure cookies on plain http://localhost. */
  COOKIE_SECURE: z.stringbool().default(true),
  /** How many proxies stand between visitors and this server. Needed to see their real address. */
  TRUSTED_PROXIES: z.coerce.number().int().min(0).max(5).default(0),
  /** Use "database" where local files do not survive a restart. */
  PHOTO_STORAGE: z.enum(['folder', 'database']).default('folder'),
  /** Folder for event photos. Defaults to apps/api/uploads. */
  UPLOAD_DIR: z
    .string()
    .min(1)
    .default(path.resolve(import.meta.dirname, '../../uploads')),
  /** Folder of the built web app. Defaults to apps/web/dist. */
  WEB_DIR: z
    .string()
    .min(1)
    .default(path.resolve(import.meta.dirname, '../../../web/dist')),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    // Only names and reasons are reported, so a secret can never reach the logs.
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
