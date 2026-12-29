import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';
import { createPrismaClient } from '../src/lib/prisma.js';
import { createTestPrisma, createTestServer } from './helpers.js';

const prisma = createTestPrisma();
const { app } = createTestServer(prisma);

afterAll(() => prisma.$disconnect());

describe('app', () => {
  it('reports healthy when the database is reachable', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { status: 'ok' } });
  });

  it('returns 503 without leaking details when the database is down', async () => {
    const broken = createPrismaClient('postgresql://nobody:secret@127.0.0.1:1/none');
    const res = await request(createTestServer(broken).app).get('/api/v1/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is not reachable' },
    });
  });

  it('returns a JSON error for an unknown route', async () => {
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: { code: 'BAD_REQUEST' } });
  });
});

describe('loadEnv', () => {
  it('names the invalid variable but never prints its value', () => {
    const load = () => loadEnv({ DATABASE_URL: 'mysql://user:topsecret@host/db' });
    expect(load).toThrow(/DATABASE_URL/);
    expect(load).not.toThrow(/topsecret/);
  });
});
