export const TEST_WORKERS = 4;

/** Each test worker has its own database, so test files can run at the same time. */
export function testDatabaseUrl(worker: number): string {
  const url = new URL(process.env.TEST_DATABASE_URL ?? '');
  // Tests delete data, so never let them near a normal database.
  if (!url.pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must point to a database whose name ends in "_test"');
  }
  url.pathname = url.pathname.replace(/_test$/, `_${worker}_test`);
  return url.href;
}
